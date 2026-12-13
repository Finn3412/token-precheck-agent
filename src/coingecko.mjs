// CoinGecko onchain (Solana) client — server-side only.
// The API key comes from the COINGECKO_API_KEY environment variable and is
// never sent to the browser or committed to the repo (see .env.example).
//
// Endpoints used (network = solana):
//   GET /onchain/networks/solana/tokens/{mint}/info   name, authorities, holders
//   GET /onchain/networks/solana/tokens/{mint}/pools  per-pool liquidity/volume/age
// Base: https://pro-api.coingecko.com/api/v3, header: x-cg-pro-api-key
// Verified live 2026-12-13 against USDC/BONK: mint_authority/freeze_authority
// are "yes"/"no" strings; holders.distribution_percentage.top_10 is a string;
// pools returns up to 20 pools (page 1), so liquidity/volume aggregate the
// returned pools and poolCount is capped at 20. Absent fields map to null and
// surface as "insufficient data" rather than invented numbers.

const BASE_URL = process.env.COINGECKO_BASE_URL || 'https://pro-api.coingecko.com/api/v3';
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isValidSolanaAddress(addr) {
  return typeof addr === 'string' && BASE58.test(addr.trim());
}

const authority = (a, k) => !(k in a) ? undefined
  : a[k] === 'no' || a[k] === null ? null : 'active';
const num = (v) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

export function normalizeMetrics({ info = {}, pools = {}, mint = null, now = new Date() } = {}) {
  const a = info?.data?.attributes ?? {};
  const allPools = Array.isArray(pools?.data) ? pools.data : [];
  // Only pools where this token is the BASE token count toward liquidity:
  // quote-side pools (e.g. fake "X / USDC" pools) inflate reserves badly.
  const basePools = mint ? allPools.filter((p) =>
    p?.relationships?.base_token?.data?.id === `solana_${mint}`) : allPools;
  const poolList = basePools;

  let liquidityUsd = null, volume24hUsd = null, oldest = null, priceChange24hPct = null, deepest = -1;
  for (const p of poolList) {
    const pa = p?.attributes ?? {};
    const reserve = num(pa.reserve_in_usd);
    if (reserve != null) liquidityUsd = (liquidityUsd ?? 0) + reserve;
    const vol = num(pa.volume_usd?.h24);
    if (vol != null) volume24hUsd = (volume24hUsd ?? 0) + vol;
    const created = pa.pool_created_at ? new Date(pa.pool_created_at) : null;
    if (created && !Number.isNaN(created) && (!oldest || created < oldest)) oldest = created;
    // Headline volatility = 24h change of the deepest pool seen so far.
    if (reserve != null && reserve >= deepest) {
      deepest = reserve;
      priceChange24hPct = num(pa.price_change_percentage?.h24) ?? priceChange24hPct;
    }
  }

  const top10 = num(a.holders?.distribution_percentage?.top_10)
    ?? num(a.holder_distribution?.top_10_percentage)
    ?? num(a.top_10_holder_percentage);

  return {
    name: a.name ?? null,
    symbol: a.symbol ?? null,
    liquidityUsd,
    volume24hUsd,
    priceChange24hPct,
    poolCount: poolList.length || null, // 0 base pools in returned page = unknown, not proof of none
    tokenAgeDays: oldest ? (now - oldest) / 86400000 : null,
    top10HolderPct: top10,
    // undefined = field absent (unknown); null = revoked ("no");
    // 'active' = still active ("yes" or an authority address).
    mintAuthority: authority(a, 'mint_authority'),
    freezeAuthority: authority(a, 'freeze_authority'),
    holderCount: num(a.holders?.count),
  };
}

async function cgGet(path, apiKey, fetchImpl = fetch) {
  const res = await fetchImpl(`${BASE_URL}${path}`, {
    headers: { 'x-cg-pro-api-key': apiKey, accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`CoinGecko API ${res.status} for ${path}`);
  return res.json();
}

export async function fetchTokenMetrics(mint, { apiKey = process.env.COINGECKO_API_KEY, fetchImpl } = {}) {
  // Local-dev proxy mode: COINGECKO_PROXY_HELPER points to a helper script
  // (run with python3) that calls CoinGecko through a credential vault and
  // prints {"info":..., "pools":...}. The key never enters this process.
  const helper = process.env.COINGECKO_PROXY_HELPER;
  if (!apiKey && helper) {
    const { execFile } = await import('node:child_process');
    const out = await new Promise((resolve, reject) =>
      execFile('python3', [helper, mint], { timeout: 45000, maxBuffer: 8 * 1024 * 1024 },
        (err, stdout) => err && !stdout ? reject(err) : resolve(stdout)));
    const parsed = JSON.parse(out);
    if (parsed.error) throw new Error(parsed.error);
    return normalizeMetrics({ ...parsed, mint });
  }
  if (!apiKey) {
    const err = new Error('COINGECKO_API_KEY is not configured on the server yet.');
    err.code = 'NO_API_KEY';
    throw err;
  }
  const [info, pools] = await Promise.all([
    cgGet(`/onchain/networks/solana/tokens/${mint}/info`, apiKey, fetchImpl),
    cgGet(`/onchain/networks/solana/tokens/${mint}/pools`, apiKey, fetchImpl),
  ]);
  return normalizeMetrics({ info, pools, mint });
}
