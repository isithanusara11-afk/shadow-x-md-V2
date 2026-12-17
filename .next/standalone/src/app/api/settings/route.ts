import { ensureReady } from "@/lib/ready";
import { getSettings, setSetting } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureReady();
  const settings = await getSettings();
  return Response.json({ ok: true, settings });
}

export async function POST(request: Request) {
  await ensureReady();
  const body = (await request.json().catch(() => ({}))) as Record<string, string>;
  const allowed = ["botName", "ownerName", "prefix", "footer", "aiEnabled", "autoReply", "welcomeText"];
  for (const key of allowed) {
    if (typeof body[key] === "string") await setSetting(key, body[key]);
  }
  return Response.json({ ok: true, settings: await getSettings() });
}
