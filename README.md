# Shadow X MD — WhatsApp Bot 🐾

WhatsApp MD bot + FitGirl repack downloader panel (Next.js + Baileys + Drizzle + Postgres).

## Deploy FREE (bot-hosting.net — no card, no sleep) ✅ recommended

1. Build the standalone bundle on a PC (or grab a ready-made deploy zip):

   ```bash
   npm install && npm run build
   cp -r .next/standalone deploy && mkdir -p deploy/.next/static deploy/public
   cp -r .next/static/* deploy/.next/static/ && cp -r public deploy/public
   cp drizzle/*.sql deploy/schema.sql
   cd deploy && zip -r shadow-x-md-deploy.zip .
   ```

2. bot-hosting.net → login (free) → **New deployment → Node.js → upload archive**
3. **Startup → Start command**:

   ```
   PORT=${SERVER_PORT:-3000} HOSTNAME=0.0.0.0 node server.js
   ```

4. **Environment** → `DATABASE_URL` = your Neon connection string
5. Open `schema.sql`, copy it, paste into **Neon → SQL Editor → Run** (creates all tables)
6. Boot → open your `*.apps.bot-hosting.cloud` URL → **📱 Pair / Link** → scan the QR
7. Click **Renew** once every 4 days to stay online (free plan rule)

Sessions are stored in `./sessions`, so the WhatsApp login survives restarts.

## Deploy on Render / Railway

- Build Command: `npm install && npm run build`
- Start Command: `npm run start`
- Env var: `DATABASE_URL`

## Run locally

```bash
npm install
cp .env.example .env      # put your DATABASE_URL here
npx drizzle-kit push
npm run build && npm run start
```

## Bot commands

`.menu` · `.fg <game>` · `.fgpop` · `.fgsel 1` · `.fgmore` · `.fgmagnet` · `.fghosts`
`.ai <msg>` · `.addfriend 94771234567 Kasun` · `.friends` · `.ping` · `.owner` · `.time` · `.joke`

Built with ❤️ by Shadow X
