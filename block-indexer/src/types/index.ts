import { schema } from '../db';

export type Address = string;
export type Utxo = typeof schema.utxos.$inferSelect;
export type Transaction = typeof schema.transactions.$inferSelect;
export type WalletBalance = typeof schema.walletBalances.$inferSelect;
