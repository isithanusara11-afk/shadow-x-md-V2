import { db } from "@/db";
import { botCommands } from "@/db/schema";
import type { BotButton } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { ensureReady } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureReady();
  const rows = await db.select().from(botCommands).orderBy(desc(botCommands.id));
  return Response.json({ ok: true, commands: rows });
}

export async function POST(request: Request) {
  await ensureReady();
  const body = (await request.json().catch(() => ({}))) as {
    id?: number;
    pattern?: string;
    category?: string;
    description?: string;
    replyText?: string;
    footer?: string;
    buttons?: BotButton[];
    enabled?: boolean;
  };

  if (body.id) {
    await db
      .update(botCommands)
      .set({
        pattern: body.pattern?.trim() || undefined,
        category: body.category,
        description: body.description,
        replyText: body.replyText,
        footer: body.footer,
        buttons: (body.buttons ?? []) as never,
        enabled: body.enabled,
      })
      .where(eq(botCommands.id, body.id));
    return Response.json({ ok: true });
  }

  const pattern = body.pattern?.trim().replace(/^\.+/, ".");
  if (!pattern || !body.replyText?.trim()) {
    return Response.json({ ok: false, error: "pattern + replyText අවශ්‍යයි" }, { status: 400 });
  }

  const buttons = (body.buttons ?? []).filter((b) => b.text?.trim()).slice(0, 3);
  try {
    const [row] = await db
      .insert(botCommands)
      .values({
        pattern,
        category: body.category?.trim() || "general",
        description: body.description?.trim() || null,
        replyText: body.replyText,
        footer: body.footer?.trim() || null,
        buttons,
      })
      .returning();
    return Response.json({ ok: true, command: row });
  } catch (err) {
    return Response.json({ ok: false, error: `මේ pattern එක දැනටමත් තියෙනවා (${(err as Error).message})` }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { id?: number; enabled?: boolean };
  if (!body.id) return Response.json({ ok: false, error: "id required" }, { status: 400 });
  await db.update(botCommands).set({ enabled: body.enabled ?? true }).where(eq(botCommands.id, body.id));
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return Response.json({ ok: false, error: "id required" }, { status: 400 });
  await db.delete(botCommands).where(eq(botCommands.id, id));
  return Response.json({ ok: true });
}
