import axios from 'axios';
import { Transaction, Utxo } from '../src/types';

export type BalanceResponseType = {
  address: string;
  amount: number;
};

export type RollbackResponseType = {
  removedCount: number;
  removedTxs: Pick<Transaction, 'txId' | 'blockNumber'>[];
  newTip: number;
};

export type PostBlocksResponseType = {
  txs: Transaction[];
  spentUtxos: Utxo[];
  createdUtxos: Utxo[];
};

export const http = axios.create({
  baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
  timeout: 4000,
  validateStatus: () => true,
});

export const waitForServer = async (retries = 15, delayMs = 300) => {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await http.get('/');
      if (r.status >= 200 && r.status < 500) return;
    } catch {
      /* ignore */
    }
    await new Promise((r) => setTimeout(r, delayMs));
  }
  throw new Error('Server did not become ready on time');
};

export const getAddressBalance = async (address: string) => {
  const r = await http.get<BalanceResponseType>(
    `/balance/${encodeURIComponent(address)}`,
  );
  if (r.status !== 200)
    throw new Error(`GET /balance/${address} -> ${r.status}`);
  return Number(r.data?.amount ?? 0);
};

export const rollbackTo = async (height: number) => {
  const r = await http.post('/rollback', null, { params: { height } });
  if (r.status !== 200)
    throw new Error(
      `/rollback?height=${height} -> ${r.status} ${JSON.stringify(r.data)}`,
    );
};
