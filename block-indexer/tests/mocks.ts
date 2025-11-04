// block-indexer/spec/mocks.ts
import { createHash } from 'crypto';
// import { Block, Transaction } from '../src/schemas/block.schema';

export type Output = { address: string; value: number };
export type Input = { txId: string; index: number };
export type Transaction = { id: string; inputs: Input[]; outputs: Output[] };
export type Block = { height: number; id: string; transactions: Transaction[] };

/** sha256(height + tx1.id + ... + txN.id) in hex */
export function computeBlockId(height: number, txIds: string[]): string {
  const concat = `${height}${txIds.join('')}`;
  return createHash('sha256').update(concat).digest('hex');
}

export function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/**
 * This si a valid block, expected to be valid after `npm run stack:init`.
 * It spends tx5[0], tx5[1] in tx6 and tx5[2] in tx7.
 */
export function makeValidBlock(): Block {
  const height = 2;
  const txs: Transaction[] = [
    {
      id: 'tx6',
      inputs: [
        { txId: 'tx5', index: 0 },
        { txId: 'tx5', index: 1 },
      ],
      outputs: [
        { address: 'addr1', value: 1 },
        { address: 'addr3', value: 29 },
      ],
    },
    {
      id: 'tx7',
      inputs: [{ txId: 'tx5', index: 2 }],
      outputs: [
        { address: 'addr1', value: 1 },
        { address: 'addr3', value: 29 },
      ],
    },
  ];
  const id = computeBlockId(
    height,
    txs.map((t) => t.id),
  );
  return { height, id, transactions: txs };
}

export const makeValidGenesisBlock = (): Block => {
  const height = 1;
  const txs: Transaction[] = [
    {
      id: 'tx1',
      inputs: [],
      outputs: [
        { address: 'addr1', value: 20 },
        { address: 'addr2', value: 10 },
      ],
    },
  ];
  const id = computeBlockId(
    height,
    txs.map((t) => t.id),
  );
  return { height, id, transactions: txs };
};

export const makeInvalidGenesisBlock = (): Block => {
  const b = makeValidGenesisBlock();
  const bad = clone(b);
  // break sum: change one output so inputs!=outputs
  bad.transactions[0].inputs = [
    { txId: 'tx1', index: 0 },
    { txId: 'tx1', index: 1 },
  ];

  bad.id = computeBlockId(
    bad.height,
    bad.transactions.map((t) => t.id),
  );
  return bad;
};

// Mutators for negative cases
export const makeBlockWithWrongHeight = (): Block => {
  const b = makeValidBlock();
  const bad = clone(b);
  bad.height = b.height + 1; // invalid (should be exactly current+1)
  bad.id = computeBlockId(
    bad.height,
    bad.transactions.map((t) => t.id),
  );
  return bad;
};

export const makeBlockWithWrongId = (): Block => {
  const b = makeValidBlock();
  const bad = clone(b);
  bad.id = 'aaabbbccc'; // wrong hash
  return bad;
};

export function makeBlockWithBadSum(): Block {
  const b = makeValidBlock();
  const bad = clone(b);
  // break sum: change one output so inputs!=outputs
  bad.transactions[0].outputs[0].value = 9999;

  bad.id = computeBlockId(
    bad.height,
    bad.transactions.map((t) => t.id),
  );
  return bad;
}
