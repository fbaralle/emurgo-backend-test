import {
  uuid,
  integer,
  pgSchema,
  varchar,
  timestamp,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const core = pgSchema('core');

export const utxos = core.table(
  'utxos',
  {
    id: uuid().primaryKey().notNull(),
    /** Height */
    blockNumber: integer().notNull(),
    /** Tx id (same as tx hash): transaction that produced the output */
    txId: varchar({ length: 255 })
      .notNull()
      .references(() => transactions.txId, {
        onDelete: 'cascade',
        onUpdate: 'cascade',
      }),
    outputIndex: integer().notNull(),
    /** Owner/Locker of the utxo, can be a script or wallet */
    address: varchar({ length: 255 }).notNull(),
    /** Locked value */
    amount: integer().notNull(),

    /** Tx id of the transaction that spent this utxo. Null if unsepent or tx is removed (rolled back) */
    spentInTxId: varchar({ length: 255 }).references(() => transactions.txId, {
      onDelete: 'set null',
      onUpdate: 'cascade',
    }),
  },
  (table) => [
    uniqueIndex('unspent_utxo_index_unique_idx')
      .on(table.txId, table.outputIndex)
      .where(sql`("spentInTxId" IS NULL)`),
    uniqueIndex('utxo_index_unique_idx').on(table.txId, table.outputIndex),
    index('spent_in_tx_id_idx').using(
      'btree',
      table.spentInTxId.asc().nullsLast(),
    ),
  ],
);

export const transactions = core.table(
  'transactions',
  {
    txId: varchar({ length: 255 }).primaryKey().notNull(),
    /** For demo purposes, we assume they are already confirmed when posted */
    confirmedAt: timestamp().notNull(),
    blockNumber: integer().notNull(),
  },
  (table) => [
    index('block_number_idx').using(
      'btree',
      table.blockNumber.asc().nullsLast(),
    ),
  ],
);

export const walletBalances = core.materializedView('wallet_balances', {
  amount: integer().default(0).notNull(),
  address: varchar({ length: 255 }).notNull(),
  utxoIdList: uuid().array().notNull(),
}).as(sql`
  WITH addresses AS (
    SELECT DISTINCT u.address
    FROM core.utxos u
  ),
  unspent AS (
    SELECT
      u.address,
      array_agg(u.id ORDER BY u."blockNumber" DESC)      AS "utxoIdList",
      SUM(u.amount)                                      AS amount
    FROM core.utxos u
    WHERE u."spentInTxId" IS NULL
    GROUP BY u.address
  )
  SELECT
    a.address,
    COALESCE(un."utxoIdList", '{}'::uuid[])              AS "utxoIdList",
    COALESCE(un.amount, 0)                               AS amount
  FROM addresses a
  LEFT JOIN unspent un USING (address)
`);
