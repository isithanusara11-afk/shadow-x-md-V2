import { db } from "@/db";
import { botCommands, botDownloads, botEvents, botFriends, botMessages } from "@/db/schema";
import { count, desc, sql } from "drizzle-orm";
import { ensureReady } from "@/lib/ready";
import { aiAvailable } from "@/lib/bot/brain";
import { getStatus, requestPairingCode, sendReply, startSession, stopSession } from "@/lib/whatsapp/session";
import { handleIncoming } from "@/lib/bot/brain";
import { DEFAULT_SESSION_KEY, logEvent } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function stats() {
  const [commands, friends, downloads, messages, events] = await Promise.all([
    db.select({ c: count() }).from(botCommands),
    db.select({ c: count() }).from(botFriends),
    db.select({ c: count() }).from(botDownloads),
    db.select({ c: count() }).from(botMessages),
    db.select({ c: count() }).from(botEvents),
  ]);
  const popular = await db
    .select({ pattern: botCommands.pattern, usageCount: botCommands.usageCount })
    .from(botCommands)
    .orderBy(desc(botCommands.usageCount))
    .limit(5);
  return {
    commands: commands[0]?.c ?? 0,
    friends: friends[0]?.c ?? 0,
    downloads: downloads[0]?.c ?? 0,
    messages: messages[0]?.c ?? 0,
    events: events[0]?.c ?? 0,
    popular,
  };
}

export async function GET() {
  await ensureReady();
  const [status, s] = await Promise.all([getStatus(), stats()]);
  return Response.json({
    ok: true,
    bot: {
      name: "Shadow X MD",
      tagline: "WhatsApp Button Bot + FitGirl Downloader",
      ai: aiAvailable(),
    },
    status,
    stats: s,
  });
}

export async function POST(request: Request) {
  await ensureReady();
  const body = (await request.json().catch(() => ({}))) as {
    action?: string;
    phone?: string;
    to?: string;
    text?: string;
  };
  const action = body.action ?? "";

  try {
    switch (action) {
      case "connect": {
        const rt = await startSession();
        await logEvent({ type: "pair", title: "Panel: connect requested" });
        return Response.json({ ok: true, status: rt.status, error: rt.lastError ?? null });
      }
      case "pair": {
        const phone = (body.phone ?? "").replace(/\D/g, "");
        if (phone.length < 9) {
          return Response.json({ ok: false, error: "Phone number එක වැරදියි (උදා: 94771234567)" }, { status: 400 });
        }
        const res = await requestPairingCode(phone);
        await logEvent({
          type: "pair",
          level: res.ok ? "success" : "error",
          title: "Pairing requested",
          detail: `${phone} → ${res.code ?? res.error ?? "-"}`,
        });
        const status = await getStatus();
        return Response.json({ ok: res.ok, code: res.code ?? null, error: res.error ?? null, status });
      }
      case "disconnect": {
        await stopSession(false);
        return Response.json({ ok: true });
      }
      case "logout": {
        await stopSession(true);
        return Response.json({ ok: true });
      }
      case "raw": {
        const to = body.to ?? "web";
        const text = body.text ?? "";
        if (!text.trim()) return Response.json({ ok: false, error: "text required" }, { status: 400 });
        const sentRaw = await sendReply({ to, reply: { text }, senderName: "Shadow Owner" });
        return Response.json({ ok: sentRaw.ok, mode: sentRaw.mode, error: sentRaw.error ?? null });
      }
      case "send": {
        const to = body.to ?? "web";
        const text = body.text ?? "";
        if (!text.trim()) return Response.json({ ok: false, error: "text required" }, { status: 400 });
        const reply = await handleIncoming({ text, chatKey: to, senderName: "You", source: "web" });
        const sent = await sendReply({ to, reply, senderName: "You" });
        return Response.json({ ok: sent.ok, reply, mode: sent.mode, error: sent.error ?? null });
      }
      case "broadcast": {
        const rows = await db.select().from(botFriends).limit(50);
        const text = body.text ?? "";
        let sent = 0;
        for (const f of rows) {
          const reply = { text, buttons: [] };
          const res = await sendReply({ to: `${f.phone}@s.whatsapp.net`, reply, senderName: f.name });
          if (res.mode === "wa") sent += 1;
        }
        await logEvent({ type: "message", title: `Broadcast to ${rows.length} friends`, detail: `${sent} delivered` });
        return Response.json({ ok: true, total: rows.length, sent });
      }
      default:
        return Response.json({ ok: false, error: `unknown action ${action}` }, { status: 400 });
    }
  } catch (err) {
    await logEvent({ level: "error", title: "Bot action failed", detail: (err as Error).message, meta: { action } });
    return Response.json({ ok: false, error: (err as Error).message }, { status: 500 });
  }
}

export async function DELETE() {
  await db.delete(botEvents).where(sql`${botEvents.sessionKey} = ${DEFAULT_SESSION_KEY}`);
  return Response.json({ ok: true });
}
