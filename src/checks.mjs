// Certification-style pre-check checklist for a Solana token.
// Every check carries its evidence number and threshold, like a lab
// pre-screening report. The score and PASS/WARN/FAIL verdicts are this
// product's own calculation — they are NOT CoinGecko fields.

const fmtUsd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const fmtPct = (n) => `${Number(n).toFixed(1)}%`;

function check(id, label, status, evidence, threshold, action) {
  return { id, label, status, evidence, threshold, ...(action ? { action } : {}) };
}
const insufficient = (id, label, threshold) =>
  check(id, label, 'WARN', 'insufficient data — field not returned by the data source', threshold,
    `Verify ${label.toLowerCase()} from another source before relying on this report.`);

export function evaluateToken(m) {
  const checks = [];

  // 1. Liquidity depth
  if (m.liquidityUsd == null) checks.push(insufficient('liquidity', 'Liquidity depth', 'PASS ≥ $100k · WARN ≥ $25k'));
  else checks.push(check('liquidity', 'Liquidity depth',
    m.liquidityUsd >= 100000 ? 'PASS' : m.liquidityUsd >= 25000 ? 'WARN' : 'FAIL',
    `total pool reserve ${fmtUsd(m.liquidityUsd)}`, 'PASS ≥ $100k · WARN ≥ $25k',
    m.liquidityUsd < 100000 ? 'Thin liquidity: expect large slippage; size any trade accordingly or wait for deeper pools.' : null));

  // 2. Holder concentration (top 10)
  if (m.top10HolderPct == null) checks.push(insufficient('holder-concentration', 'Holder concentration (top 10)', 'PASS ≤ 30% · WARN ≤ 50%'));
  else checks.push(check('holder-concentration', 'Holder concentration (top 10)',
    m.top10HolderPct <= 30 ? 'PASS' : m.top10HolderPct <= 50 ? 'WARN' : 'FAIL',
    `top 10 holders own ${fmtPct(m.top10HolderPct)} of supply`, 'PASS ≤ 30% · WARN ≤ 50%',
    m.top10HolderPct > 30 ? 'Concentrated supply: a few wallets can move or dump the price.' : null));

  // 3. Token age (oldest pool)
  if (m.tokenAgeDays == null) checks.push(insufficient('token-age', 'Token age (oldest pool)', 'PASS ≥ 90d · WARN ≥ 14d'));
  else checks.push(check('token-age', 'Token age (oldest pool)',
    m.tokenAgeDays >= 90 ? 'PASS' : m.tokenAgeDays >= 14 ? 'WARN' : 'FAIL',
    `oldest pool is ${Math.floor(m.tokenAgeDays)} days old`, 'PASS ≥ 90d · WARN ≥ 14d',
    m.tokenAgeDays < 90 ? 'Young token: little track record; treat as unproven until it survives longer.' : null));

  // 4. 24h volume / liquidity ratio
  if (m.volume24hUsd == null || m.liquidityUsd == null) {
    checks.push(insufficient('volume-liquidity', '24h volume / liquidity', 'PASS 0.05–2.0× · WARN 0.01–5.0×'));
  } else if (m.liquidityUsd <= 0) {
    checks.push(check('volume-liquidity', '24h volume / liquidity', 'FAIL',
      'liquidity is $0 — ratio undefined', 'PASS 0.05–2.0× · WARN 0.01–5.0×',
      'No liquidity: the token cannot be traded reliably.'));
  } else {
    const ratio = m.volume24hUsd / m.liquidityUsd;
    const status = ratio >= 0.05 && ratio <= 2 ? 'PASS'
      : ratio >= 0.01 && ratio <= 5 ? 'WARN' : 'FAIL';
    checks.push(check('volume-liquidity', '24h volume / liquidity', status,
      `${fmtUsd(m.volume24hUsd)} volume ÷ ${fmtUsd(m.liquidityUsd)} liquidity = ${ratio.toFixed(2)}×`,
      'PASS 0.05–2.0× · WARN 0.01–5.0×',
      status !== 'PASS' ? (ratio > 2 ? 'Volume far above liquidity: possible wash trading or a hype spike.' : 'Very low turnover: the market may be inactive or illiquid.') : null));
  }

  // 5. Price volatility (24h)
  if (m.priceChange24hPct == null) checks.push(insufficient('volatility', 'Price volatility (24h)', 'PASS ≤ 20% · WARN ≤ 50%'));
  else {
    const abs = Math.abs(m.priceChange24hPct);
    checks.push(check('volatility', 'Price volatility (24h)',
      abs <= 20 ? 'PASS' : abs <= 50 ? 'WARN' : 'FAIL',
      `24h price change ${m.priceChange24hPct >= 0 ? '+' : ''}${fmtPct(m.priceChange24hPct)}`,
      'PASS ≤ 20% · WARN ≤ 50%',
      abs > 20 ? 'Sharp 24h move: wait for the price to settle before judging.' : null));
  }

  // 6. Pool count
  if (m.poolCount == null) checks.push(insufficient('pool-count', 'Pool count', 'PASS ≥ 5 · WARN ≥ 2'));
  else checks.push(check('pool-count', 'Pool count',
    m.poolCount >= 5 ? 'PASS' : m.poolCount >= 2 ? 'WARN' : 'FAIL',
    `${m.poolCount} pool(s) found`, 'PASS ≥ 5 · WARN ≥ 2',
    m.poolCount < 5 ? 'Few pools: price discovery depends on one or two venues.' : null));

  // 7. Mint authority (can supply be inflated?)
  if (m.mintAuthority === undefined) checks.push(insufficient('mint-authority', 'Mint authority revoked', 'PASS = revoked'));
  else checks.push(check('mint-authority', 'Mint authority revoked',
    m.mintAuthority ? 'FAIL' : 'PASS',
    m.mintAuthority ? 'mint authority still active (CoinGecko reports: yes)' : 'mint authority revoked — supply cannot be inflated',
    'PASS = revoked',
    m.mintAuthority ? 'Mint authority active: supply can be inflated at any time. High risk.' : null));

  // 8. Freeze authority (can holders be frozen?)
  if (m.freezeAuthority === undefined) checks.push(insufficient('freeze-authority', 'Freeze authority revoked', 'PASS = revoked'));
  else checks.push(check('freeze-authority', 'Freeze authority revoked',
    m.freezeAuthority ? 'WARN' : 'PASS',
    m.freezeAuthority ? 'freeze authority still active (CoinGecko reports: yes)' : 'freeze authority revoked — holders cannot be frozen',
    'PASS = revoked',
    m.freezeAuthority ? 'Freeze authority active: holder accounts could be frozen.' : null));

  const points = { PASS: 100, WARN: 50, FAIL: 0 };
  const score = Math.round(checks.reduce((s, c) => s + points[c.status], 0) / checks.length);
  const overall = checks.some((c) => c.status === 'FAIL') ? 'FAIL'
    : checks.some((c) => c.status === 'WARN') ? 'WARN' : 'PASS';
  const nextActions = checks.filter((c) => c.action).map((c) => `[${c.status}] ${c.label}: ${c.action}`);

  return { overall, score, checks, nextActions,
    scoreNote: 'Score and verdicts are calculated by Token Pre-Check Agent from the evidence above; they are not CoinGecko fields.' };
}
