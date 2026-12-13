# Token Pre-Check Agent

Certification-style pre-screening for Solana tokens. Paste a mint address and the
agent runs an 8-point checklist — liquidity depth, holder concentration, token age,
24h volume/liquidity, price volatility, pool count, mint authority, freeze
authority — then issues a **PASS / WARN / FAIL** report where every verdict carries
its evidence number, its threshold, and a concrete next action.

Built for the Superteam × CoinGecko **Long Tail** hackathon (AI Agents track).
The idea comes from product-certification pre-screening: before a product goes to
the lab, an engineer checks the obvious failure points first. This agent does the
same for a token before you ape in.

> **Status (2026-12-13): live data verified.** Real CoinGecko Solana onchain
> lookups run end-to-end (see live examples below). Sample reports use
> hand-written illustrative numbers, are labelled **SAMPLE DATA** everywhere,
> and are not real tokens or real results.

## Setup

Requires Node.js ≥ 20. No dependencies to install.

```bash
cp .env.example .env   # then put your CoinGecko API key in .env
npm test               # 9 unit tests (checklist logic + response normalisation)
npm start              # http://localhost:3000
```

Without a key the server still runs: sample reports work, and live lookups return
a clear "not configured yet" message instead of fabricated data.

## How CoinGecko API is used

Server-side only (the key never reaches the browser), base
`https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`:

| Endpoint | Used for |
|---|---|
| `GET /onchain/networks/solana/tokens/{mint}/info` | token name/symbol, mint & freeze authority, holder distribution |
| `GET /onchain/networks/solana/tokens/{mint}/pools` | per-pool reserve (liquidity), 24h volume, 24h price change, pool creation time |

Live reports are attributed **"Data by CoinGecko API"** in the UI. Fields the API
does not return are shown as *insufficient data* (WARN) — never invented.
Liquidity/volume aggregate only pools where the token is the **base** token
(quote-side pools, e.g. fake "X / USDC" pools, inflate reserves badly), from
the first page of pools the API returns (up to 20).

### Live examples (real data, 2026-12-13)

| Token | Mint | Verdict | Score | Highlights |
|---|---|---|---|---|
| Bonk (BONK) | `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263` | WARN | 94 | $635k liquidity, 14 pools, authorities revoked; top-10 holders 40.4% |
| Faucat (FAUCAT) | `AUNQGCVWy4kXuaYmrpx9qgNibc3Ze2fS5oPnUTQiDBEo` | FAIL | 44 | $23k liquidity, pool <1 day old, volume/liquidity 103×, +238% in 24h |
| USD Coin (USDC) | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | FAIL | 44 | mint/freeze authority still active; no base-token pools in returned page → pool checks *insufficient data* |

Numbers move with the market; re-run the mint in the demo to see current values.
The score and PASS/WARN/FAIL verdicts are calculated by this product from the
evidence shown; they are **not** CoinGecko fields.

## How Solana is used

The product is Solana-native: input is a Solana mint address (base58-validated),
and all market/safety data comes from CoinGecko's Solana onchain network
(`networks/solana/...`), including Solana-specific mint/freeze authority checks.
It is strictly read-only — no wallet connection, no signing, no transfers.

## Checklist thresholds

| Check | PASS | WARN | FAIL |
|---|---|---|---|
| Liquidity depth | ≥ $100k | ≥ $25k | < $25k |
| Top-10 holder concentration | ≤ 30% | ≤ 50% | > 50% |
| Token age (oldest pool) | ≥ 90 days | ≥ 14 days | < 14 days |
| 24h volume / liquidity | 0.05–2.0× | 0.01–5.0× | outside |
| Price volatility (24h) | ≤ 20% | ≤ 50% | > 50% |
| Pool count | ≥ 5 | ≥ 2 | < 2 |
| Mint authority | revoked | — | still active |
| Freeze authority | revoked | still active | — |

Overall = FAIL if any check fails, else WARN if any warns, else PASS.
Score = average of PASS 100 / WARN 50 / FAIL 0.

## Screenshots

Rendered 2026-12-13 from the app's live report data (BONK / FAUCAT fetched
from CoinGecko that day; sample labelled SAMPLE DATA):

![Home](docs/screenshots/00-home.png)
![BONK live WARN report](docs/screenshots/01-live-bonk-warn.png)
![FAUCAT live FAIL report](docs/screenshots/02-live-faucat-fail.png)
![Sample PASS report](docs/screenshots/03-sample-pass.png)

Demo video: `docs/demo-video.mp4` (75s). Deployment: `docs/DEPLOYMENT.md`
(Render free tier, `render.yaml` included; set `COINGECKO_API_KEY` in the
host dashboard, never in the repo).

## Disclaimer

Not financial advice. A PASS means "no obvious red flags on this checklist",
not "safe to buy".
