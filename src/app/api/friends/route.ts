import { db } from "@/db";
import { botFriends } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { ensureReady } from "@/lib/ready";
import { logEvent } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureReady();
  const rows = await db.select().from(botFriends).orderBy(desc(botFriends.id));
  return Response.json({ ok: true, friends: rows });
}

export async function POST(request: Request) {
  await ensureReady();
  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    phone?: string;
    tag?: string;
    note?: string;
  };
  const phone = (body.phone ?? "").replace(/\D/g, "");
  if (phone.length < 9) {
    return Response.json({ ok: false, error: "Phone එක දෙන්න — country code එකත් එක්ක (උදා: 94771234567)" }, { status: 400 });
  }
  try {
    const [row] = await db
      .insert(botFriends)
      .values({
        name: body.name?.trim() || "Friend",
        phone,
        tag: body.tag?.trim() || "friend",
        note: body.note?.trim() || null,
      })
      .returning();
    await logEvent({ type: "pair", level: "success", title: `Friend added: ${row.name}`, detail: phone });
    return Response.json({ ok: true, friend: row });
  } catch {
    return Response.json({ ok: false, error: "මේ number එක දැනටමත් list එකේ තියෙනවා" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { id?: number; autoReply?: boolean };
  if (!body.id) return Response.json({ ok: false, error: "id required" }, { status: 400 });
  await db.update(botFriends).set({ autoReply: body.autoReply ?? true }).where(eq(botFriends.id, body.id));
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return Response.json({ ok: false, error: "id required" }, { status: 400 });
  await db.delete(botFriends).where(eq(botFriends.id, id));
  return Response.json({ ok: true });
}
