import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** A button that the bot attaches to a WhatsApp reply (MD button message). */
export type BotButton = {
  id: string;
  text: string;
  /** optional external url button */
  url?: string;
};

/** One WhatsApp session (auth state) persisted in Postgres. */
export const botSessions = pgTable(
  "bot_sessions",
  {
    id: serial("id").primaryKey(),
    sessionKey: text("session_key").notNull(),
    phone: text("phone"),
    ownerName: text("owner_name"),
    status: text("status").notNull().default("disconnected"),
    pairingCode: text("pairing_code"),
    qr: text("qr"),
    creds: jsonb("creds"),
    lastError: text("last_error"),
    connectedAt: timestamp("connected_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("bot_sessions_key_idx").on(t.sessionKey)],
);

/** Activity feed shown in the panel. */
export const botEvents = pgTable("bot_events", {
  id: serial("id").primaryKey(),
  sessionKey: text("session_key").notNull().default("shadow-x"),
  level: text("level").notNull().default("info"), // info | warn | error | success
  type: text("type").notNull().default("system"), // system | pair | message | command | fitgirl
  title: text("title").notNull(),
  detail: text("detail"),
  meta: jsonb("meta"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Custom commands the owner builds in the panel (with WhatsApp buttons). */
export const botCommands = pgTable(
  "bot_commands",
  {
    id: serial("id").primaryKey(),
    pattern: text("pattern").notNull(), // e.g. ".menu"
    category: text("category").notNull().default("general"),
    description: text("description"),
    replyText: text("reply_text").notNull(),
    buttons: jsonb("buttons").$type<BotButton[]>().default([]).notNull(),
    footer: text("footer"),
    enabled: boolean("enabled").default(true).notNull(),
    usageCount: integer("usage_count").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("bot_commands_pattern_idx").on(t.pattern)],
);

/** Friend / contact list used for pairing + auto reply allowlist. */
export const botFriends = pgTable(
  "bot_friends",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    tag: text("tag").default("friend").notNull(),
    note: text("note"),
    autoReply: boolean("auto_reply").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("bot_friends_phone_idx").on(t.phone)],
);

/** FitGirl repack download jobs created from the panel or from WhatsApp. */
export const botDownloads = pgTable(
  "bot_downloads",
  {
    id: serial("id").primaryKey(),
    ref: text("ref").notNull(),
    gameTitle: text("game_title").notNull(),
    gameUrl: text("game_url").notNull(),
    image: text("image"),
    repackSize: text("repack_size"),
    originalSize: text("original_size"),
    host: text("host").notNull(),
    magnet: text("magnet"),
    partCount: integer("part_count").default(0).notNull(),
    parts: jsonb("parts").$type<string[]>().default([]).notNull(),
    status: text("status").notNull().default("ready"),
    requester: text("requester").default("panel").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("bot_downloads_ref_idx").on(t.ref)],
);

/** Chat history (both WhatsApp traffic and the web test chat). */
export const botMessages = pgTable("bot_messages", {
  id: serial("id").primaryKey(),
  chatKey: text("chat_key").notNull().default("web"),
  senderName: text("sender_name").notNull().default("user"),
  body: text("body").notNull(),
  direction: text("direction").notNull(), // in | out
  buttons: jsonb("buttons").$type<BotButton[]>(),
  imageUrl: text("image_url"),
  source: text("source").notNull().default("web"), // web | wa
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Simple key/value settings for the bot brain. */
export const botSettings = pgTable(
  "bot_settings",
  {
    id: serial("id").primaryKey(),
    key: text("key").notNull(),
    value: text("value"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("bot_settings_key_idx").on(t.key)],
);

export type BotSession = typeof botSessions.$inferSelect;
export type BotEvent = typeof botEvents.$inferSelect;
export type BotCommand = typeof botCommands.$inferSelect;
export type BotFriend = typeof botFriends.$inferSelect;
export type BotDownload = typeof botDownloads.$inferSelect;
export type BotMessage = typeof botMessages.$inferSelect;
