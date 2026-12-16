import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { WASocket } from "@whiskeysockets/baileys";
import { db } from "@/db";
import { botMessages, botSessions } from "@/db/schema";
import type { BotButton } from "@/db/schema";
import { eq } from "drizzle-orm";
import { handleIncoming, type BrainReply } from "@/lib/bot/brain";
import { DEFAULT_SESSION_KEY, logEvent } from "@/lib/store";

export type SessionStatus =
  | "disconnected"
  | "connecting"
  | "qr"
  | "pairing"
  | "connected"
  | "error";

export type WaLogItem = {
  id: string;
  chatKey: string;
  senderName: string;
  body: string;
  direction: "in" | "out";
  buttons?: BotButton[];
  ts: string;
};

type Runtime = {
  sessionKey: string;
  status: SessionStatus;
  phone?: string;
  qr?: string;
  qrSvg?: string;
  pairingCode?: string;
  lastError?: string;
  connectedAt?: string;
  sock?: WASocket;
  pairingPhone?: string;
  reconnects: number;
  logs: WaLogItem[];
};

const globalForWa = globalThis as typeof globalThis & {
  __shadowWaRuntime?: Runtime;
};

function authDir(sessionKey = DEFAULT_SESSION_KEY): string {
  // Persistent folder so the WhatsApp session survives restarts / renews.
  // Override with AUTH_DIR=/absolute/path if the host gives you a data volume.
  return (
    process.env.AUTH_DIR
      ? path.join(process.env.AUTH_DIR, sessionKey)
      : path.join(process.cwd(), "sessions", sessionKey)
  );
}

function runtime(): Runtime {
  if (!globalForWa.__shadowWaRuntime) {
    globalForWa.__shadowWaRuntime = {
      sessionKey: DEFAULT_SESSION_KEY,
      status: "disconnected",
      reconnects: 0,
      logs: [],
    };
  }
  return globalForWa.__shadowWaRuntime;
}

function pushLog(item: Omit<WaLogItem, "id" | "ts">): void {
  const rt = runtime();
  rt.logs.unshift({ ...item, id: Math.random().toString(36).slice(2), ts: new Date().toISOString() });
  rt.logs = rt.logs.slice(0, 120);
}

async function persist(patch: {
  status?: SessionStatus;
  phone?: string | null;
  pairingCode?: string | null;
  qr?: string | null;
  lastError?: string | null;
  connectedAt?: Date | null;
}): Promise<void> {
  try {
    await db
      .update(botSessions)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(botSessions.sessionKey, runtime().sessionKey));
  } catch {
    /* ignore */
  }
}

function jidFor(raw: string): string {
  const clean = raw.replace(/[^0-9]/g, "");
  if (!clean) return raw;
  if (raw.includes("@")) return raw;
  if (raw.endsWith("-g.us")) return raw;
  return `${clean}@s.whatsapp.net`;
}

/* ------------------------------------------------------------------ */

export async function startSession(options?: { pairingPhone?: string }): Promise<Runtime> {
  const rt = runtime();
  if (rt.status === "connected" || rt.status === "connecting" || rt.status === "pairing") {
    if (options?.pairingPhone && rt.status === "connecting") rt.pairingPhone = options.pairingPhone;
    return rt;
  }

  rt.status = "connecting";
  rt.lastError = undefined;
  rt.pairingPhone = options?.pairingPhone;
  await persist({ status: "connecting", lastError: null });
  await logEvent({ type: "pair", title: "WhatsApp socket starting", detail: `auth dir: ${authDir()}` });

  try {
    const baileys = await import("@whiskeysockets/baileys");
    await fs.mkdir(authDir(), { recursive: true });
    const { state, saveCreds } = await baileys.useMultiFileAuthState(authDir());

    const sock = baileys.default({
      auth: state,
      printQRInTerminal: false,
      browser: baileys.Browsers.ubuntu("Chrome"),
      markOnlineOnConnect: false,
      syncFullHistory: false,
      connectTimeoutMs: 60_000,
      getMessage: async () => ({ conversation: "Shadow X MD" }),
    });
    rt.sock = sock;

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr) {
        rt.status = "qr";
        rt.qr = qr;
        void persist({ status: "qr", qr });
        void logEvent({ type: "pair", level: "warn", title: "QR code generated", detail: "Scan from WhatsApp → Linked devices" });
      }
      if (connection === "connecting") {
        rt.status = "connecting";
        void persist({ status: "connecting" });
        if (!state.creds.registered) void tryPairing();
      }
      if (connection === "open") {
        rt.status = "connected";
        rt.reconnects = 0;
        rt.connectedAt = new Date().toISOString();
        rt.phone = sock.user?.id?.split(":")[0] ?? undefined;
        rt.qr = undefined;
        rt.pairingCode = undefined;
        void persist({ status: "connected", phone: rt.phone ?? null, qr: null, pairingCode: null, connectedAt: new Date(), lastError: null });
        void logEvent({ type: "pair", level: "success", title: "WhatsApp connected", detail: rt.phone ?? "" });
      }
      if (connection === "close") {
        const code = (lastDisconnect?.error as { output?: { statusCode?: number } } | undefined)?.output?.statusCode;
        const loggedOut = code === baileys.DisconnectReason.loggedOut;
        rt.status = loggedOut ? "disconnected" : "connecting";
        rt.sock = undefined;
        void persist({ status: rt.status });
        void logEvent({
          type: "pair",
          level: loggedOut ? "error" : "warn",
          title: loggedOut ? "Logged out" : "Connection closed",
          detail: `status code: ${code ?? "?"}`,
        });
        if (loggedOut) {
          void fs.rm(authDir(), { recursive: true, force: true }).catch(() => undefined);
          void db.update(botSessions).set({ creds: null }).where(eq(botSessions.sessionKey, DEFAULT_SESSION_KEY));
        } else if (rt.reconnects < 4) {
          rt.reconnects += 1;
          setTimeout(() => void startSession(), 3000);
        } else {
          rt.status = "error";
          rt.lastError = "Reconnect failed after several attempts. Pair again.";
          void persist({ status: "error", lastError: rt.lastError });
        }
      }
    });

    sock.ev.on("messages.upsert", async (upsert) => {
      for (const msg of upsert.messages) {
        if (!msg.message || msg.key.fromMe) continue;
        const body =
          msg.message.conversation ??
          msg.message.extendedTextMessage?.text ??
          msg.message.buttonsResponseMessage?.selectedDisplayText ??
          msg.message.listResponseMessage?.title ??
          "";
        if (!body) continue;
        const chatKey = msg.key.remoteJid ?? "unknown";
        const senderName =
          msg.pushName ?? chatKey.split("@")[0] ?? "user";
        const buttonsPayload = msg.message.buttonsResponseMessage?.selectedButtonId ?? undefined;

        pushLog({ chatKey, senderName, body, direction: "in" });
        try {
          await db.insert(botMessages).values({
            chatKey,
            senderName,
            body,
            direction: "in",
            source: "wa",
          });
        } catch {
          /* ignore */
        }
        void logEvent({ type: "message", title: `WA in: ${body.slice(0, 60)}`, detail: chatKey });

        let reply: BrainReply;
        try {
          reply = await handleIncoming({
            text: buttonsPayload ? `${buttonsPayload}` : body,
            chatKey,
            senderName,
            senderJid: msg.key.participant ?? chatKey,
            source: "wa",
          });
        } catch (err) {
          reply = { text: `⚠️ Bot error: ${(err as Error).message}` };
        }
        await sendReply({ to: chatKey, reply, senderName });
      }
    });

    return rt;
  } catch (err) {
    rt.status = "error";
    rt.lastError = (err as Error).message;
    await persist({ status: "error", lastError: rt.lastError });
    await logEvent({ type: "pair", level: "error", title: "Baileys failed to start", detail: rt.lastError });
    return rt;
  }
}

async function tryPairing(): Promise<void> {
  const rt = runtime();
  const phone = rt.pairingPhone;
  if (!phone || !rt.sock) return;
  const sock = rt.sock;
  setTimeout(async () => {
    try {
      const code = await sock.requestPairingCode(phone.replace(/\D/g, ""));
      rt.pairingCode = code;
      rt.status = "pairing";
      rt.qr = undefined;
      await persist({ status: "pairing", pairingCode: code, qr: null });
      await logEvent({ type: "pair", level: "success", title: "Pairing code ready", detail: `${phone} → ${code}` });
    } catch (err) {
      rt.lastError = (err as Error).message;
      await logEvent({ type: "pair", level: "error", title: "Pairing code request failed", detail: rt.lastError });
    }
  }, 2500);
}

export async function requestPairingCode(phone: string): Promise<{ ok: boolean; code?: string; status: SessionStatus; error?: string }> {
  const rt = runtime();
  rt.pairingPhone = phone.replace(/\D/g, "");
  if (!rt.sock) {
    await startSession({ pairingPhone: rt.pairingPhone });
    return { ok: true, status: runtime().status, code: runtime().pairingCode };
  }
  try {
    const code = await rt.sock.requestPairingCode(rt.pairingPhone);
    rt.pairingCode = code;
    rt.status = "pairing";
    await persist({ status: "pairing", pairingCode: code });
    return { ok: true, code, status: rt.status };
  } catch (err) {
    const raw = (err as Error).message;
    const friendly = /rate.?over.?limit|rate-overlimit/i.test(raw)
      ? "WhatsApp එක මේ IP එකෙන් pairing code request ලාවල් limit කරලා (rate-overlimit). QR එකෙන් link කරන්න — 100% වැඩ කරනවා. Code එකට පැයක් විතර wait කරලා ආයෙ try කරන්න."
      : raw;
    await logEvent({ type: "pair", level: "warn", title: "Pairing code blocked", detail: raw });
    return { ok: false, status: rt.status, error: friendly };
  }
}

export async function stopSession(logout = false): Promise<void> {
  const rt = runtime();
  try {
    await rt.sock?.end(undefined);
  } catch {
    /* ignore */
  }
  rt.sock = undefined;
  rt.status = "disconnected";
  rt.pairingCode = undefined;
  rt.qr = undefined;
  rt.reconnects = 0;
  await persist({ status: "disconnected", pairingCode: null, qr: null });
  if (logout) {
    await fs.rm(authDir(), { recursive: true, force: true }).catch(() => undefined);
  }
  await logEvent({ type: "pair", level: "warn", title: logout ? "Logged out + auth cleared" : "Socket stopped" });
}

export async function getStatus() {
  const rt = runtime();
  let dbPhone: string | null = null;
  let dbStatus: SessionStatus = rt.status;
  try {
    const rows = await db.select().from(botSessions).where(eq(botSessions.sessionKey, rt.sessionKey)).limit(1);
    dbPhone = rows[0]?.phone ?? null;
    if (rt.status === "disconnected" && !rt.sock && rows[0]?.status) {
      // never trust a stale "connected" flag without a live socket
      dbStatus = rows[0].status === "connected" ? "disconnected" : (rows[0].status as SessionStatus);
    }
  } catch {
    /* ignore */
  }

  return {
    sessionKey: rt.sessionKey,
    status: rt.status,
    persistedStatus: dbStatus,
    phone: rt.phone ?? dbPhone,
    pairingCode: rt.pairingCode ?? null,
    qr: rt.qrSvg ?? (rt.qr ? await qrSvg(rt.qr) : null),
    hasSocket: Boolean(rt.sock),
    lastError: rt.lastError ?? null,
    connectedAt: rt.connectedAt ?? null,
    baileys: Boolean(rt.sock),
  };
}

async function qrSvg(data: string): Promise<string | null> {
  try {
    const QRCode = await import("qrcode");
    return await QRCode.toString(data, { type: "svg", margin: 1, width: 260 });
  } catch {
    return null;
  }
}

export async function sendReply(input: { to: string; reply: BrainReply; senderName?: string }): Promise<{ ok: boolean; error?: string; mode: "wa" | "panel" }> {
  const rt = runtime();
  const buttons = (input.reply.buttons ?? []).slice(0, 3);
  pushLog({
    chatKey: input.to,
    senderName: "Shadow X MD",
    body: input.reply.text,
    direction: "out",
    buttons,
  });
  try {
    await db.insert(botMessages).values({
      chatKey: input.to,
      senderName: "Shadow X MD",
      body: input.reply.text,
      direction: "out",
      buttons: buttons as never,
      imageUrl: input.reply.imageUrl ?? null,
      source: rt.sock ? "wa" : "web",
    });
  } catch {
    /* ignore */
  }

  if (!rt.sock || rt.status !== "connected") {
    return { ok: true, mode: "panel" };
  }

  try {
    const content = buttons.length
      ? {
          replyButtons: {
            body: input.reply.text,
            footer: "⚡ Shadow X MD",
            buttons: buttons.map((b) => ({ id: b.id, text: b.text })),
          },
        }
      : { text: input.reply.text };

    await rt.sock.sendMessage(jidFor(input.to), content);
    return { ok: true, mode: "wa" };
  } catch (err) {
    const message = (err as Error).message;
    await logEvent({ level: "error", title: "Send failed", detail: message });
    try {
      await rt.sock.sendMessage(jidFor(input.to), { text: input.reply.text });
      return { ok: true, mode: "wa" };
    } catch (err2) {
      return { ok: false, error: `${message} | ${(err2 as Error).message}`, mode: "panel" };
    }
  }
}

export function recentWaLogs(): WaLogItem[] {
  return runtime().logs.slice(0, 40);
}
