# Shadow X MD — WhatsApp Bot 🐾

WhatsApp MD bot + FitGirl repack downloader panel (Next.js + Baileys + Drizzle + Postgres).

## Free hosting (bot-hosting.net / any Node.js panel)

**Start command:**
```
npm install --omit=dev --no-audit --no-fund && npm run start
```

**Environment variable:**
- `DATABASE_URL` = your Postgres connection string (Neon free tier works)

Then open the app URL -> **/pair** -> scan QR with WhatsApp.

> This repo includes a prebuilt `.next` folder so the panel does NOT need to run `next build` (saves RAM).
> Database tables are auto-created on boot.

## Local run / rebuild
```bash
npm install
cp .env.example .env
npm run build
npm run start
```
