// Zero-dependency Node server: static UI + JSON API.
// The CoinGecko key stays server-side (env COINGECKO_API_KEY, or a local
// .env file that is git-ignored). Without a key, live checks return a clear
// 503 and the UI offers clearly-labelled sample data instead.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateToken } from './checks.mjs';
import { SAMPLE_TOKENS } from './sample-data.mjs';
import { fetchTokenMetrics, isValidSolanaAddress } from './coingecko.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = join(root, 'public');

// Minimal .env loader (KEY=value lines); real env vars win.
const envPath = join(root, '.env');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const json = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
};

export const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/health') {
      return json(res, 200, { ok: true, liveDataConfigured: Boolean(process.env.COINGECKO_API_KEY || process.env.COINGECKO_PROXY_HELPER) });
    }
    if (url.pathname === '/api/samples') {
      return json(res, 200, SAMPLE_TOKENS.map(({ id, name, symbol, isSample, disclaimer }) =>
        ({ id, name, symbol, isSample, disclaimer })));
    }
    const sampleMatch = url.pathname.match(/^\/api\/sample\/([\w-]+)$/);
    if (sampleMatch) {
      const s = SAMPLE_TOKENS.find((t) => t.id === sampleMatch[1]);
      if (!s) return json(res, 404, { error: 'unknown sample id' });
      return json(res, 200, { source: 'sample', isSample: true, disclaimer: s.disclaimer,
        name: s.name, symbol: s.symbol, metrics: s.metrics, report: evaluateToken(s.metrics) });
    }
    if (url.pathname === '/api/check') {
      const mint = (url.searchParams.get('mint') || '').trim();
      if (!isValidSolanaAddress(mint)) {
        return json(res, 400, { error: 'Please provide a valid Solana mint address (base58, 32–44 chars).' });
      }
      try {
        const metrics = await fetchTokenMetrics(mint);
        return json(res, 200, { source: 'coingecko', isSample: false, mint,
          name: metrics.name, symbol: metrics.symbol, metrics,
          report: evaluateToken(metrics), attribution: 'Data by CoinGecko API' });
      } catch (err) {
        if (err.code === 'NO_API_KEY') {
          return json(res, 503, { error: 'Live data is not configured yet (server has no CoinGecko API key). Try the labelled sample reports below.' });
        }
        return json(res, 502, { error: `Live lookup failed: ${err.message}` });
      }
    }
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (!/^[\w.-]+$/.test(file)) return json(res, 404, { error: 'not found' });
    const body = await readFile(join(publicDir, file));
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    return res.end(body);
  } catch {
    return json(res, 404, { error: 'not found' });
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  server.listen(port, () => console.log(`Token Pre-Check Agent on http://localhost:${port} (live data: ${(process.env.COINGECKO_API_KEY || process.env.COINGECKO_PROXY_HELPER) ? 'configured' : 'NOT configured — sample mode'})`));
}
