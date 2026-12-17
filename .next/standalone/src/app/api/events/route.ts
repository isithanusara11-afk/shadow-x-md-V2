import { db } from "@/db";
import { botEvents } from "@/db/schema";
import { desc } from "drizzle-orm";
import { ensureReady } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureReady();
  const rows = await db.select().from(botEvents).orderBy(desc(botEvents.id)).limit(80);
  return Response.json({ ok: true, events: rows });
}
