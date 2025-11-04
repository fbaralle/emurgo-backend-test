import { describe, it, beforeAll, expect } from 'vitest';
import {
  http,
  getAddressBalance,
  BalanceResponseType,
  PostBlocksResponseType,
  RollbackResponseType,
} from '../tests/helpers';
import {
  makeBlockWithBadSum,
  makeBlockWithWrongId,
  makeInvalidGenesisBlock,
  makeValidBlock,
  makeValidGenesisBlock,
} from '../tests/mocks';

/**
 * IMPORTANT:
 * - Run `npm run stack:init` before these tests (DB up, migrations + seed, app running on :3000).
 * - Tests are serial and stateful: they snapshot balances, apply a block, verify, then rollback.
 */

describe('E2E over HTTP (Axios → localhost)', () => {
  let preAddr1 = 0;
  let preAddr3 = 0;

  beforeAll(async () => {
    preAddr1 = await getAddressBalance('addr1');
    preAddr3 = await getAddressBalance('addr3');
  });

  it('GET /balance/:address returns a number', async () => {
    const res = await http.get<BalanceResponseType>('/balance/addr1');
    expect(res.status).toBe(200);
    expect(typeof res.data?.amount).toBe('number');
  });

  it('POST /blocks rejects wrong block id', async () => {
    const bad = makeBlockWithWrongId();
    const res = await http.post<PostBlocksResponseType>('/blocks', bad);
    expect(res.status).toBe(400);
  });

  it('POST /blocks rejects input/output sum mismatch', async () => {
    const bad = makeBlockWithBadSum();
    const res = await http.post<PostBlocksResponseType>('/blocks', bad);
    expect(res.status).toBe(400);
  });

  it('POST /blocks accepts a valid block and updates balances', async () => {
    const valid = makeValidBlock();
    const res = await http.post<PostBlocksResponseType>('/blocks', valid);
    expect(res.status).toBe(201);

    const a1 = await getAddressBalance('addr1');
    const a3 = await getAddressBalance('addr3');

    // Assert change without depending on absolute seed values
    expect(a1).not.toBe(preAddr1);
    expect(a3).not.toBe(preAddr3);

    // Cleanup for other runs
    await http.post('/rollback', null, { params: { height: 1 } });
  });

  it('POST /rollback?height=1 restores balances', async () => {
    // Post valid block
    const valid = makeValidBlock();
    const res1 = await http.post<PostBlocksResponseType>('/blocks', valid);
    expect(res1.status).toBe(201);

    // Now rollback
    const res2 = await http.post<RollbackResponseType>('/rollback', null, {
      params: { height: 1 },
    });
    expect(res2.status).toBe(201);

    const a1 = await getAddressBalance('addr1');
    const a3 = await getAddressBalance('addr3');

    expect(a1).toBe(preAddr1);
    expect(a3).toBe(preAddr3);
  });

  it('POST /blocks rejects wrong height after previous apply should 400', async () => {
    // Apply once
    const valid = makeValidBlock();
    let res = await http.post('/blocks', valid);
    expect(res.status).toBe(201);

    // Re-apply same block: tip advanced, so height check should fail
    res = await http.post('/blocks', valid);
    expect(res.status).toBe(400);

    // Cleanup for other runs
    await http.post('/rollback', null, { params: { height: 1 } });
  });

  it('POST /blocks should accept a valid Genesis block', async () => {
    // Rollback to genesis
    await http.post('/rollback', null, { params: { height: 0 } });

    // Apply valid genesis block
    const validGenesisBlock = makeValidGenesisBlock();
    const res = await http.post('/blocks', validGenesisBlock);
    expect(res.status).toBe(201);
  });

  it('POST /blocks reject invalid Genesis block', async () => {
    // Rollback to genesis
    await http.post('/rollback', null, { params: { height: 0 } });

    // Apply invalid genesis block
    const validGenesisBlock = makeInvalidGenesisBlock();
    const res = await http.post('/blocks', validGenesisBlock);
    expect(res.status).toBe(400);

    // Cleanup for other runs
    await http.post('/rollback', null, { params: { height: 1 } });
  });
});
