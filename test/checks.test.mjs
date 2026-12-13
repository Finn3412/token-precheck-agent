import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateToken } from '../src/checks.mjs';
import { SAMPLE_TOKENS } from '../src/sample-data.mjs';

const healthy = {
  liquidityUsd: 850000, top10HolderPct: 22, tokenAgeDays: 210,
  volume24hUsd: 340000, priceChange24hPct: 6.5, poolCount: 14,
  mintAuthority: null, freezeAuthority: null,
};

test('healthy token passes all checks', () => {
  const r = evaluateToken(healthy);
  assert.equal(r.overall, 'PASS');
  assert.equal(r.score, 100);
  assert.ok(r.checks.every((c) => c.status === 'PASS'));
  assert.ok(r.checks.every((c) => c.evidence.length > 0));
});

test('any FAIL makes overall FAIL and yields a next action', () => {
  const r = evaluateToken({ ...healthy, liquidityUsd: 4000, mintAuthority: 'SomeAuthority111' });
  assert.equal(r.overall, 'FAIL');
  assert.ok(r.nextActions.length >= 2);
});

test('WARN without FAIL makes overall WARN', () => {
  const r = evaluateToken({ ...healthy, poolCount: 3 });
  assert.equal(r.overall, 'WARN');
});

test('missing data is WARN (insufficient data), never invented', () => {
  const r = evaluateToken({ ...healthy, top10HolderPct: null });
  const c = r.checks.find((x) => x.id === 'holder-concentration');
  assert.equal(c.status, 'WARN');
  assert.match(c.evidence, /insufficient data/i);
});

test('zero liquidity fails volume/liquidity instead of dividing by zero', () => {
  const r = evaluateToken({ ...healthy, liquidityUsd: 0 });
  const c = r.checks.find((x) => x.id === 'volume-liquidity');
  assert.equal(c.status, 'FAIL');
  assert.ok(Number.isFinite(r.score));
});

test('sample tokens are explicitly labelled sample and cover PASS/WARN/FAIL', () => {
  assert.equal(SAMPLE_TOKENS.length, 3);
  for (const s of SAMPLE_TOKENS) {
    assert.equal(s.isSample, true);
    assert.match(s.disclaimer, /sample/i);
  }
  const overalls = SAMPLE_TOKENS.map((s) => evaluateToken(s.metrics).overall).sort();
  assert.deepEqual(overalls, ['FAIL', 'PASS', 'WARN']);
});
