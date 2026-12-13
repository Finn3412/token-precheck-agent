import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMetrics, isValidSolanaAddress } from '../src/coingecko.mjs';

// Synthetic fixture shaped like CoinGecko onchain responses.
// This is a test fixture only — not real market data or a real result.
const infoFixture = {
  data: { attributes: {
    name: 'Fixture Token', symbol: 'FIX',
    mint_authority: 'no', freeze_authority: 'yes',
    holders: { distribution_percentage: { top_10: 31.5 } },
  } },
};
const poolsFixture = {
  data: [
    { attributes: { reserve_in_usd: '120000', volume_usd: { h24: '30000' },
      price_change_percentage: { h24: '-12.5' }, pool_created_at: '2026-09-01T00:00:00Z' } },
    { attributes: { reserve_in_usd: '80000', volume_usd: { h24: '10000' },
      price_change_percentage: { h24: '-10' }, pool_created_at: '2026-10-01T00:00:00Z' } },
  ],
};

test('normalizeMetrics aggregates pools and holder data', () => {
  const m = normalizeMetrics({ info: infoFixture, pools: poolsFixture, now: new Date('2026-12-13T00:00:00Z') });
  assert.equal(m.liquidityUsd, 200000);
  assert.equal(m.volume24hUsd, 40000);
  assert.equal(m.poolCount, 2);
  assert.equal(m.top10HolderPct, 31.5);
  assert.equal(m.mintAuthority, null);
  assert.equal(m.freezeAuthority, 'active');
  assert.ok(m.tokenAgeDays > 100);
});

test('normalizeMetrics returns nulls for absent fields, not invented numbers', () => {
  const m = normalizeMetrics({ info: {}, pools: {}, now: new Date() });
  assert.equal(m.top10HolderPct, null);
  assert.equal(m.tokenAgeDays, null);
  assert.equal(m.poolCount, null);
});

test('Solana address validation accepts base58 32-44 chars only', () => {
  assert.equal(isValidSolanaAddress('So11111111111111111111111111111111111111112'), true);
  assert.equal(isValidSolanaAddress('not an address!'), false);
  assert.equal(isValidSolanaAddress(''), false);
  assert.equal(isValidSolanaAddress('0OIl'.repeat(10)), false); // non-base58 chars
});
