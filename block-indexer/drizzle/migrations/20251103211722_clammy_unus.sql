CREATE SCHEMA "core";

CREATE TABLE "core"."transactions" (
	"txId" varchar(255) PRIMARY KEY NOT NULL,
	"confirmedAt" timestamp NOT NULL,
	"blockNumber" integer NOT NULL
);

CREATE TABLE "core"."utxos" (
	"id" uuid PRIMARY KEY NOT NULL,
	"blockNumber" integer NOT NULL,
	"txId" varchar(255) NOT NULL,
	"outputIndex" integer NOT NULL,
	"address" varchar(255) NOT NULL,
	"amount" integer NOT NULL,
	"spentInTxId" varchar(255)
);

ALTER TABLE "core"."utxos" ADD CONSTRAINT "utxos_txId_transactions_txId_fk" FOREIGN KEY ("txId") REFERENCES "core"."transactions"("txId") ON DELETE cascade ON UPDATE cascade;
ALTER TABLE "core"."utxos" ADD CONSTRAINT "utxos_spentInTxId_transactions_txId_fk" FOREIGN KEY ("spentInTxId") REFERENCES "core"."transactions"("txId") ON DELETE set null ON UPDATE cascade;
CREATE INDEX "block_number_idx" ON "core"."transactions" USING btree ("blockNumber");
CREATE UNIQUE INDEX "unspent_utxo_index_unique_idx" ON "core"."utxos" USING btree ("txId","outputIndex") WHERE ("spentInTxId" IS NULL);
CREATE UNIQUE INDEX "utxo_index_unique_idx" ON "core"."utxos" USING btree ("txId","outputIndex");
CREATE INDEX "spent_in_tx_id_idx" ON "core"."utxos" USING btree ("spentInTxId");
CREATE MATERIALIZED VIEW "core"."wallet_balances" AS (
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
);