// SAMPLE DATA ONLY — hand-written illustrative numbers used to develop and
// demo the checklist before a CoinGecko API key is available.
// These are NOT real tokens, NOT CoinGecko data, and NOT real results.
// The UI must always label them as sample.

const DISCLAIMER = 'Sample data for development/demo only — not a real token, not CoinGecko data, not a real result.';

export const SAMPLE_TOKENS = [
  {
    id: 'sample-pass', isSample: true, disclaimer: DISCLAIMER,
    name: 'Sample Healthy Token', symbol: 'SAMPLE-PASS',
    metrics: { liquidityUsd: 850000, top10HolderPct: 22, tokenAgeDays: 210,
      volume24hUsd: 340000, priceChange24hPct: 6.5, poolCount: 14,
      mintAuthority: null, freezeAuthority: null },
  },
  {
    id: 'sample-warn', isSample: true, disclaimer: DISCLAIMER,
    name: 'Sample Borderline Token', symbol: 'SAMPLE-WARN',
    metrics: { liquidityUsd: 60000, top10HolderPct: 41, tokenAgeDays: 45,
      volume24hUsd: 9000, priceChange24hPct: -28, poolCount: 3,
      mintAuthority: null, freezeAuthority: 'SampleFreezeAuthority1111111111111111111' },
  },
  {
    id: 'sample-fail', isSample: true, disclaimer: DISCLAIMER,
    name: 'Sample Risky Token', symbol: 'SAMPLE-FAIL',
    metrics: { liquidityUsd: 4000, top10HolderPct: 78, tokenAgeDays: 2,
      volume24hUsd: 60000, priceChange24hPct: 180, poolCount: 1,
      mintAuthority: 'SampleMintAuthority111111111111111111111', freezeAuthority: null },
  },
];
