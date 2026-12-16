import { db } from "@/db";
import { botMessages } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { handleIncoming } from "@/lib/bot/brain";
import { ensureReady } from "@/lib/ready";
import { sendReply } from "@/lib/whatsapp/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const WEB_CHAT = "web";

export async function GET() {
  await ensureReady();
  const rows = await db
    .select()
    .from(botMessages)
    .where(eq(botMessages.chatKey, WEB_CHAT))
    .orderBy(asc(botMessages.id))
    .limit(120);
  return Response.json({ ok: true, messages: rows });
}

export async function POST(request: Request) {
  await ensureReady();
  const body = (await request.json().catch(() => ({}))) as { text?: string; senderName?: string };
  const text = (body.text ?? "").trim();
  if (!text) return Response.json({ ok: false, error: "text required" }, { status: 400 });
  const senderName = body.senderName?.trim() || "You";

  await db.insert(botMessages).values({
    chatKey: WEB_CHAT,
    senderName,
    body: text,
    direction: "in",
    source: "web",
  });

  const reply = await handleIncoming({ text, chatKey: WEB_CHAT, senderName, source: "web" });
  const sent = await sendReply({ to: WEB_CHAT, reply, senderName });

  return Response.json({ ok: true, reply, mode: sent.mode, error: sent.error ?? null });
}

export async function DELETE() {
  await db.delete(botMessages).where(eq(botMessages.chatKey, WEB_CHAT));
  return Response.json({ ok: true });
}
