# Deployment plan (free, no card)

## Recommended: Render free web service
Why: zero-dependency Node server runs as-is (`npm start`, respects `PORT`),
free tier needs no card for a web service, env vars are set in the dashboard
so the CoinGecko key never enters the repo or chat. Caveat: free services
sleep after inactivity and cold-start ~30-60s — acceptable for judging;
mention it in the submission so judges wait for first load.

Steps for Finn (after GitHub repo is public):
1. Sign in at render.com with GitHub (Finn3412), authorize the repo.
2. New → Blueprint → select the repo (render.yaml is included), or
   New → Web Service → runtime Node, build command `true`, start `npm start`, plan Free.
3. When prompted for `COINGECKO_API_KEY`, paste the key from the CoinGecko
   email directly into Render's dashboard field. Do not send it in chat.
4. Deploy, open the `https://token-precheck-agent.onrender.com` URL,
   check `/api/health` shows liveDataConfigured true, run BONK mint once.
5. Send the URL back for the Superteam submission form.

## Alternatives considered
- Railway: trial credit, then card — not reliably free.
- Fly.io: requires card. Rejected (Finn: free only, no card).
- Vercel: free, but this is a long-running Node server; would need a
  serverless refactor of src/server.mjs. Only if Render fails.
- Altare sandbox (already owned, permanent free): could run the server and
  expose its port, but uptime/URL stability for judges is unproven and the
  key would need to be placed on that box. Backup only.

## Key safety
Key lives only in: Secure Vault (local proxy mode) and, after step 3,
Render's env-var store. Repo contains `.env.example` with a placeholder only.
Rotate/revoke after the hackathon if desired; Analyst access ends 2026-12-31.
