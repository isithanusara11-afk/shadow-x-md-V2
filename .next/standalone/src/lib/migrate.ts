import { pool } from "@/db";

/**
 * Auto-create tables on boot so the app works on hosts where
 * `drizzle-kit push` cannot run (low RAM / no devDependencies).
 * Safe to run repeatedly (IF NOT EXISTS / ADD COLUMN IF NOT EXISTS).
 */
export async function migrate(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS bot_sessions (
        id SERIAL PRIMARY KEY,
        session_key TEXT NOT NULL UNIQUE,
        phone TEXT,
        owner_name TEXT,
        status TEXT NOT NULL DEFAULT 'disconnected',
        pairing_code TEXT,
        qr TEXT,
        creds JSONB,
        last_error TEXT,
        connected_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_events (
        id SERIAL PRIMARY KEY,
        session_key TEXT NOT NULL DEFAULT 'shadow-x',
        level TEXT NOT NULL DEFAULT 'info',
        type TEXT NOT NULL DEFAULT 'system',
        title TEXT NOT NULL,
        detail TEXT,
        meta JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_commands (
        id SERIAL PRIMARY KEY,
        pattern TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL DEFAULT 'general',
        description TEXT,
        reply_text TEXT NOT NULL,
        buttons JSONB NOT NULL DEFAULT '[]'::jsonb,
        footer TEXT,
        enabled BOOLEAN NOT NULL DEFAULT true,
        usage_count INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_friends (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL UNIQUE,
        tag TEXT NOT NULL DEFAULT 'friend',
        note TEXT,
        auto_reply BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_downloads (
        id SERIAL PRIMARY KEY,
        ref TEXT NOT NULL UNIQUE,
        game_title TEXT NOT NULL,
        game_url TEXT NOT NULL,
        image TEXT,
        repack_size TEXT,
        original_size TEXT,
        host TEXT NOT NULL,
        magnet TEXT,
        part_count INTEGER NOT NULL DEFAULT 0,
        parts JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL DEFAULT 'ready',
        requester TEXT NOT NULL DEFAULT 'panel',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_messages (
        id SERIAL PRIMARY KEY,
        chat_key TEXT NOT NULL DEFAULT 'web',
        sender_name TEXT NOT NULL DEFAULT 'user',
        body TEXT NOT NULL,
        direction TEXT NOT NULL,
        buttons JSONB,
        image_url TEXT,
        source TEXT NOT NULL DEFAULT 'web',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_settings (
        id SERIAL PRIMARY KEY,
        key TEXT NOT NULL UNIQUE,
        value TEXT,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  } finally {
    client.release();
  }
}
