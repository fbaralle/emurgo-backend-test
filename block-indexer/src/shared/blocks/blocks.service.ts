import { and, eq, gt, sql } from 'drizzle-orm';
import { db, schema } from '../../db';
import { Injectable, Logger } from '@nestjs/common';
import { Block } from '../../schemas/block.schema';
import { randomUUID } from 'crypto';
import { Address, Utxo } from '../../types';

@Injectable()
export class BlocksService {
  private readonly logger = new Logger(BlocksService.name);

  /** If block data is valid and consistent this service adds data to db */
  async postBlocks(block: Block, isDryRunMode: boolean) {
    this.logger.log('Posting new block', block);

    const { data } = await db.transaction(async (tx) => {
      // 1. Insert transations from block
      const txListInsert = block.transactions.map((tx) => ({
        txId: tx.id,
        confirmedAt: new Date(),
        blockNumber: block.height,
      }));

      const txs = await tx
        .insert(schema.transactions)
        .values(txListInsert)
        .returning();

      // 2. Mark spent UTXOs (one UPDATE per input)
      const utxosSpentToUpdate = block.transactions.flatMap((tx) => {
        return tx.inputs.map((input) => ({
          txId: input.txId,
          outputIndex: input.index,
          spentInTxId: tx.id,
        }));
      });

      const spentUtxos: Array<Utxo> = [];

      for (const input of utxosSpentToUpdate) {
        const updated = await tx
          .update(schema.utxos)
          .set({ spentInTxId: input.spentInTxId })
          .where(
            and(
              eq(schema.utxos.txId, input.txId),
              eq(schema.utxos.outputIndex, input.outputIndex),
            ),
          )
          .returning();
        // returning() gives an array; push all (or just first if you know it’s 1)
        spentUtxos.push(...updated);
      }

      const utxosNewListInsert = block.transactions.flatMap((tx) => {
        return tx.outputs.map((output, idx) => ({
          id: randomUUID(),
          blockNumber: block.height,
          txId: tx.id,
          outputIndex: idx,
          address: output.address,
          amount: output.value,
          spentInTxId: null,
        }));
      });

      const createdUtxos = await tx
        .insert(schema.utxos)
        .values(utxosNewListInsert)
        .returning();

      // 3. Refresh materialized view for balances
      await tx.execute(sql`REFRESH MATERIALIZED VIEW ${schema.walletBalances}`);

      if (isDryRunMode) {
        tx.rollback();
      }

      return {
        data: {
          txs,
          spentUtxos,
          createdUtxos,
        },
      };
    });

    return data;
  }

  async getWalletBalance(address: Address) {
    this.logger.log(`Get address balance address=${address}`);

    const [balance] = await db
      .select({
        address: schema.walletBalances.address,
        amount: schema.walletBalances.amount,
      })
      .from(schema.walletBalances)
      .where(eq(schema.walletBalances.address, address))
      .limit(1);

    if (!balance) {
      throw new Error('Address not found');
    }

    return balance;
  }

  async rollbackBlocks(height: number) {
    this.logger.log(`Rollback to block number ${height}`);

    return await db.transaction(async (tx) => {
      // 1) Delete all transactions with blockNumber > height
      //    - This will:
      //      a) DELETE UTXOs produced by those txs (cascade via utxos.txId FK)
      //      b) SET NULL utxos.spentInTxId where the spending tx is being deleted (set null FK)
      const deleted = await tx
        .delete(schema.transactions)
        .where(gt(schema.transactions.blockNumber, height))
        .returning({
          txId: schema.transactions.txId,
          blockNumber: schema.transactions.blockNumber,
        });

      // 2) Refresh materialized view for balances
      await tx.execute(sql`REFRESH MATERIALIZED VIEW ${schema.walletBalances}`);

      // 3) Return some info
      return {
        removedCount: deleted.length,
        removedTxs: deleted,
        newTip:
          (
            await tx
              .select({
                max: sql<number>`COALESCE(MAX(${schema.transactions.blockNumber}), 0)`,
              })
              .from(schema.transactions)
          )[0]?.max ?? 0,
      };
    });
  }
}
