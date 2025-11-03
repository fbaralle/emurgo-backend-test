TRUNCATE TABLE core.utxos, core.transactions RESTART IDENTITY CASCADE;

-- =========================================
-- Seed demo data: transactions & UTXOs
-- - tx1, tx2: funding (no inputs; create initial UTXOs)
-- - tx3, tx4, tx5: EACH has 2 inputs and 3 outputs; sums match
-- Block numbers strictly increasing from 1
-- =========================================

-- Transactions
INSERT INTO "core"."transactions" ("txId","confirmedAt","blockNumber") VALUES
  ('tx1','2025-01-01T00:00:00Z',1),
  ('tx2','2025-01-01T00:00:00Z',1),
  ('tx3','2025-01-01T00:00:00Z',1),
  ('tx4','2025-01-01T00:00:00Z',1),
  ('tx5','2025-01-01T00:00:00Z',1);

-- UTXOs (outputs of each transaction). 
-- For inputs, we just mark previous outputs with spentInTxId.

-- tx1 outputs (total 100): 50 + 30 + 20
INSERT INTO "core"."utxos" ("id","blockNumber","txId","outputIndex","address","amount","spentInTxId") VALUES
  ('11111111-1111-1111-1111-111111111100',1,'tx1',0,'addr1',50,'tx3'), -- spent in tx3 (input #1)
  ('11111111-1111-1111-1111-111111111101',1,'tx1',1,'addr2',30,'tx3'), -- spent in tx3 (input #2)
  ('11111111-1111-1111-1111-111111111102',1,'tx1',2,'addr3',20,'tx4'); -- spent in tx4 (input #1)

-- tx2 outputs (total 100): 40 + 25 + 35
INSERT INTO "core"."utxos" ("id","blockNumber","txId","outputIndex","address","amount","spentInTxId") VALUES
  ('22222222-2222-2222-2222-222222222200',1,'tx2',0,'addr4',40,'tx4'), -- spent in tx4 (input #2)
  ('22222222-2222-2222-2222-222222222201',1,'tx2',1,'addr5',25,'tx5'), -- spent in tx5 (input #1)
  ('22222222-2222-2222-2222-222222222202',1,'tx2',2,'addr6',35,'tx5'); -- spent in tx5 (input #2)

-- tx3 (block 3): inputs = tx1[0]=50 + tx1[1]=30 => 80; outputs 3 totaling 80
INSERT INTO "core"."utxos" ("id","blockNumber","txId","outputIndex","address","amount","spentInTxId") VALUES
  ('33333333-3333-3333-3333-333333333300',1,'tx3',0,'addr7',40,NULL),
  ('33333333-3333-3333-3333-333333333301',1,'tx3',1,'addr8',30,NULL),
  ('33333333-3333-3333-3333-333333333302',1,'tx3',2,'addr1',10,NULL);

-- tx4 (block 4): inputs = tx1[2]=20 + tx2[0]=40 => 60; outputs 3 totaling 60
INSERT INTO "core"."utxos" ("id","blockNumber","txId","outputIndex","address","amount","spentInTxId") VALUES
  ('44444444-4444-4444-4444-444444444400',1,'tx4',0,'addr9',25,NULL),
  ('44444444-4444-4444-4444-444444444401',1,'tx4',1,'addr2',20,NULL),
  ('44444444-4444-4444-4444-444444444402',1,'tx4',2,'addr10',15,NULL);

-- tx5 (block 5): inputs = tx2[1]=25 + tx2[2]=35 => 60; outputs 3 totaling 60
INSERT INTO "core"."utxos" ("id","blockNumber","txId","outputIndex","address","amount","spentInTxId") VALUES
  ('55555555-5555-5555-5555-555555555500',1,'tx5',0,'addr3',10,NULL),
  ('55555555-5555-5555-5555-555555555501',1,'tx5',1,'addr7',20,NULL),
  ('55555555-5555-5555-5555-555555555502',1,'tx5',2,'addr10',30,NULL);

REFRESH MATERIALIZED VIEW "core"."wallet_balances";