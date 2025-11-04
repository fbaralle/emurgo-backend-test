import {
  Injectable,
  PipeTransform,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { BlockSchema, Block } from '../schemas/block.schema';
import { createHash } from 'crypto';
import { ChainService } from '../shared/chain/chain.service';
import { db, schema } from '../db';
import { and, eq, isNull } from 'drizzle-orm';

export const getInputId = (txId: string, index: number) => {
  return txId + ':' + index;
};

export const assertValidTxId = (txId: string) => {
  const match = /^tx(\d+)$/.exec(txId);
  return match;
};

@Injectable()
export class BlockValidationPipe implements PipeTransform {
  private readonly logger = new Logger(BlockValidationPipe.name);

  constructor(private readonly chainService: ChainService) {}

  async transform(value: unknown): Promise<Block> {
    // 1) Schema validation
    const parsed = BlockSchema.safeParse(value);
    this.logger.debug('value', value);

    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ');
      throw new BadRequestException(`Invalid block payload: [${issues}]`);
    }

    this.logger.debug('> Schema is valid');

    const block = parsed.data;

    // 2) Height validation
    const currentHeight = await this.chainService.getCurrentHeight(); // 0 if no blocks yet
    const expectedHeight = currentHeight === 0 ? 1 : currentHeight + 1;
    if (block.height !== expectedHeight) {
      throw new BadRequestException(
        `Invalid height: got ${block.height}, expected ${expectedHeight} (current tip: ${currentHeight})`,
      );
    }

    this.logger.debug('> Block HEIGHT is valid');

    // 3) Block ID validation: sha256(height + tx1.id + tx2.id + ... + txN.id)
    const concat = `${block.height}${block.transactions.map((t) => t.id).join('')}`;
    const expectedId = createHash('sha256').update(concat).digest('hex');

    if (block.id !== expectedId) {
      throw new BadRequestException(
        `Invalid block id. Expected sha256(height+txIds)=${expectedId}`,
      );
    }

    this.logger.debug('> Block ID is valid');

    //  4) UTXOs verification
    //    - Resolve input values from referenced outputs.
    //    - Does not support a tx to spend outputs created by earlier txs in the same block. It only supports inputs already existing in DB.
    //    - Prevent double-spend within the same incoming block and vs. DB.

    const txs = parsed.data.transactions;

    const isGenesisBlock = block.height === 1;

    // If it's the first ever block, there are no inputs to validate, so just validate outputs
    if (isGenesisBlock) {
      this.logger.debug('Genesis block post in progress');

      for (const tx of txs) {
        if (tx.inputs.length > 0) {
          throw new BadRequestException(
            `Transactions in genesis block can not use any utxos inputs. Provide empty inputs list for txId=${tx.id}`,
          );
        }
      }

      return block;
    }

    // Map all requested inputs in block to a unique mapping: keeps track of spent utxos during txs aggregation within a block
    const blockRequestedInputsMap = new Map<
      string,
      { amount: number; spent: boolean } | null
    >(
      parsed.data.transactions
        .flatMap((tx) => tx.inputs)
        .map((inpt) => {
          if (!assertValidTxId(inpt.txId)) {
            throw new BadRequestException(
              `Invalid txId '${inpt.txId}'. Expected format 'tx{integer}'.`,
            );
          }

          return [getInputId(inpt.txId, inpt.index), null];
        }),
    );

    // Validate and process 1 transaction at a time sequentially
    for (const tx of txs) {
      this.logger.debug(`Processing TX txId=${tx.id}`);

      // Find all used inputs in DB in parallel, throws if an utxo is not found or already spent
      const txFoundInputs = await Promise.all(
        tx.inputs.map(async (input) => {
          this.logger.debug(
            `Searching input txId=${input.txId}, index=${input.index}`,
          );
          const [utxo] = await db
            .select()
            .from(schema.utxos)
            .where(
              and(
                eq(schema.utxos.outputIndex, input.index),
                eq(schema.utxos.txId, input.txId),
                isNull(schema.utxos.spentInTxId),
              ),
            );

          // Check if is found in DB
          if (!utxo) {
            throw new BadRequestException(
              `Invalid UTXO. Not found or already spent: txId=${input.txId}, index=${input.index}`,
            );
          }

          const keyId = getInputId(utxo.txId, utxo.outputIndex);
          const utxoInMap = blockRequestedInputsMap.get(keyId);
          const isSpent = utxoInMap?.spent;

          if (isSpent) {
            throw new BadRequestException(
              `UTXO already spent in other transaction: txId=${utxo.txId}, index=${utxo.outputIndex}`,
            );
          }

          return {
            key: keyId,
            amount: Number(utxo.amount),
            spent: Boolean(utxo.spentInTxId),
          };
        }),
      );

      this.logger.debug(txFoundInputs);

      // Add found data to requested inputs map (only for utxos found and not alrady spent)
      txFoundInputs.forEach((inpt) => {
        blockRequestedInputsMap.set(inpt.key, {
          amount: inpt.amount,
          spent: inpt.spent,
        });
      });

      // Validate spending and total sum
      let txTotalInputAmount: number = 0;

      tx.inputs.forEach((txInpt) => {
        const keyId = getInputId(txInpt.txId, txInpt.index);
        const utxo = blockRequestedInputsMap.get(keyId);

        if (!utxo) {
          throw new BadRequestException(
            `UTXO not found. txId=${txInpt.txId}, index=${txInpt.index}`,
          );
        }
        const isSpent = utxo?.spent;

        if (isSpent) {
          throw new BadRequestException(
            `UTXO already spent in this transaction: txId=${txInpt.txId}, index=${txInpt.index}`,
          );
        }

        txTotalInputAmount += Number(utxo?.amount);

        // Mark utxo as spent
        blockRequestedInputsMap.set(keyId, {
          amount: utxo.amount,
          spent: true,
        });
      });

      const txTotalOutputAmount = tx.outputs.reduce((acc, out) => {
        return (acc += Number(out.value));
      }, 0);

      const diff = txTotalInputAmount - txTotalOutputAmount;
      this.logger.debug({ txTotalInputAmount, txTotalOutputAmount, diff });

      if (diff !== 0) {
        throw new BadRequestException(
          `Tx balance is not correct. txId=${tx.id}, Balance=${diff}`,
        );
      }

      this.logger.debug(`> Transaction with txId=${tx.id} is valid`);
    }

    this.logger.debug('✅ Block is valid');

    return block; // pass validated, enriched Block forward to controller/handler
  }
}
