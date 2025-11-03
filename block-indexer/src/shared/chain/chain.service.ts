import { and, desc, eq, isNull } from 'drizzle-orm';
import { transactions, utxos } from '../../db/schema';
import { Injectable } from '@nestjs/common';
import { db } from '../../db';
import { createHash } from 'crypto';
import { Block } from '../../schemas/block.schema';

@Injectable()
export class ChainService {
  /** Returns current chain tip height (0 if no blocks yet). */
  async getCurrentHeight(): Promise<number> {
    const query = await db
      .select({ blockNumber: transactions.blockNumber })
      .from(transactions)
      .orderBy(desc(transactions.blockNumber))
      .limit(1);

    return query[0]?.blockNumber ?? 0;
  }

  /** Returns the UTXO amount and spent flag for a previous output, or null if not found. */
  async findUtxoByTxIdAndIndex(
    txId: string,
    index: number,
  ): Promise<{ amount: number } | null> {
    const query = await db
      .select({ amount: utxos.amount })
      .from(utxos)
      .where(
        and(
          eq(utxos.txId, txId),
          eq(utxos.outputIndex, index),
          isNull(utxos.spentInTxId),
        ),
      );

    return query[0] ?? null;
  }

  createBlockHash(block: Block) {
    const concat = `${block.height}${block.transactions.map((t) => t.id).join('')}`;
    const expectedId = createHash('sha256').update(concat).digest('hex');

    return expectedId;
  }
}
