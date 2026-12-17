import { db } from "@/db";
import { botCommands, botEvents, botSessions, botSettings } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const DEFAULT_SESSION_KEY = "shadow-x";

export const DEFAULT_SETTINGS: Record<string, string> = {
  botName: "Shadow X MD",
  prefix: ".",
  ownerName: "Shadow Owner",
  footer: "⚡ Shadow X MD WhatsApp Bot",
  aiEnabled: "true",
  autoReply: "true",
  welcomeText:
    "👋 ආයුබෝවන් {name}!\nමම *Shadow X MD* bot 😎\n\n`.menu` type කරලා menu එක ගන්න.\n🎮 FitGirl games download කරන්නත් මම හදාගෙන ඉන්නවා.",
};

export async function ensureSeed(): Promise<void> {
  await db
    .insert(botSessions)
    .values({ sessionKey: DEFAULT_SESSION_KEY, status: "disconnected" })
    .onConflictDoNothing();

  const rows = Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ key, value }));
  await db.insert(botSettings).values(rows).onConflictDoNothing();

  const sample = [
    {
      pattern: ".rules",
      category: "group",
      description: "Group rules card",
      replyText:
        "📜 *Group Rules*\n\n1️⃣ Spam කරන්න එපා\n2️⃣ Abuse කරන්න එපා\n3️⃣ Admin ලාට respect දෙන්න\n4️⃣ Game requests → `.fg <name>`",
      buttons: [
        { id: "menu", text: "📜 Menu" },
        { id: "owner", text: "👑 Owner" },
      ],
    },
    {
      pattern: ".thanks",
      category: "fun",
      description: "Thank you card",
      replyText: "🖤 පිෂේ! ඔයාට ගොඩක් ස්තූතියි 🤝\n\nShadow X MD එක දිගටම support කරන්න 🚀",
      buttons: [{ id: "menu", text: "⬅️ Menu" }],
    },
    {
      pattern: ".site",
      category: "general",
      description: "Important links",
      replyText: "🔗 *Useful Links*\n\n🎮 FitGirl: fitgirl-repacks.site\n🤖 Bot Panel: /fitgirl",
      buttons: [{ id: "fitgirl", text: "🎮 FitGirl" }],
    },
  ];
  await db.insert(botCommands).values(sample).onConflictDoNothing();
}

export async function getSettings(): Promise<Record<string, string>> {
  try {
    const rows = await db.select().from(botSettings);
    const map: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const r of rows) if (r.value !== null) map[r.key] = r.value;
    return map;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db
    .insert(botSettings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: botSettings.key, set: { value, updatedAt: new Date() } });
}

export async function logEvent(input: {
  level?: "info" | "warn" | "error" | "success";
  type?: "system" | "pair" | "message" | "command" | "fitgirl";
  title: string;
  detail?: string;
  meta?: unknown;
  sessionKey?: string;
}): Promise<void> {
  try {
    await db.insert(botEvents).values({
      level: input.level ?? "info",
      type: input.type ?? "system",
      title: input.title.slice(0, 180),
      detail: input.detail?.slice(0, 2000),
      meta: (input.meta ?? null) as never,
      sessionKey: input.sessionKey ?? DEFAULT_SESSION_KEY,
    });
  } catch {
    /* logging must never break the bot */
  }
}

export async function bumpCommandUsage(pattern: string): Promise<void> {
  try {
    await db
      .update(botCommands)
      .set({ usageCount: sql`${botCommands.usageCount} + 1` })
      .where(eq(botCommands.pattern, pattern));
  } catch {
    /* ignore */
  }
}
