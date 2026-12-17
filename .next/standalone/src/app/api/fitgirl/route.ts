import { db } from "@/db";
import { botDownloads } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { ensureReady } from "@/lib/ready";
import {
  buildDownloadScript,
  getGame,
  popularRepacks,
  searchRepacks,
  shortTitle,
} from "@/lib/fitgirl";
import { logEvent } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function ref(): string {
  return `shx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function GET(request: Request) {
  await ensureReady();
  const url = new URL(request.url);
  const q = url.searchParams.get("q");
  const gameUrl = url.searchParams.get("url");
  const refParam = url.searchParams.get("ref");
  const format = url.searchParams.get("format");
  const pop = url.searchParams.get("pop");

  try {
    if (refParam) {
      const rows = await db.select().from(botDownloads).where(eq(botDownloads.ref, refParam)).limit(1);
      const job = rows[0];
      if (!job) return Response.json({ ok: false, error: "job not found" }, { status: 404 });
      if (format === "script") {
        const script = buildDownloadScript(job.gameTitle, job.host, job.parts, job.magnet ?? undefined);
        return new Response(script, {
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "content-disposition": `attachment; filename="shadow-x-${refParam}.bat"`,
          },
        });
      }
      return Response.json({ ok: true, job });
    }

    if (gameUrl) {
      const game = await getGame(gameUrl);
      await logEvent({ type: "fitgirl", title: `Parts fetched: ${game.title}`, detail: `${game.totalParts} parts` });
      return Response.json({ ok: true, game });
    }

    if (pop) {
      const results = await popularRepacks(8);
      return Response.json({ ok: true, results });
    }

    if (q) {
      const results = await searchRepacks(q, 8);
      await logEvent({ type: "fitgirl", title: `FitGirl search: ${q}`, detail: `${results.length} results` });
      return Response.json({ ok: true, results });
    }

    const jobs = await db.select().from(botDownloads).orderBy(desc(botDownloads.id)).limit(25);
    return Response.json({ ok: true, jobs });
  } catch (err) {
    return Response.json({ ok: false, error: (err as Error).message }, { status: 502 });
  }
}

export async function POST(request: Request) {
  await ensureReady();
  const body = (await request.json().catch(() => ({}))) as {
    url?: string;
    title?: string;
    hostKey?: string;
    requester?: string;
  };
  if (!body.url) return Response.json({ ok: false, error: "game url required" }, { status: 400 });

  try {
    const game = await getGame(body.url);
    const host = game.hosts.find((h) => h.key === body.hostKey) ?? game.hosts[0];
    if (!host) return Response.json({ ok: false, error: "මේ game එකට direct links නෑ" }, { status: 404 });

    const [job] = await db
      .insert(botDownloads)
      .values({
        ref: ref(),
        gameTitle: shortTitle(body.title || game.title, 120),
        gameUrl: game.url,
        image: game.image ?? null,
        repackSize: game.repackSize ?? null,
        originalSize: game.originalSize ?? null,
        host: host.label,
        magnet: game.magnet ?? null,
        partCount: host.links.length,
        parts: host.links,
        requester: body.requester?.slice(0, 60) || "panel",
        status: "ready",
      })
      .returning();

    await logEvent({
      type: "fitgirl",
      level: "success",
      title: `Download job created: ${job.gameTitle}`,
      detail: `${host.label} • ${host.links.length} parts`,
      meta: { ref: job.ref },
    });

    return Response.json({ ok: true, job });
  } catch (err) {
    return Response.json({ ok: false, error: (err as Error).message }, { status: 502 });
  }
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return Response.json({ ok: false, error: "id required" }, { status: 400 });
  await db.delete(botDownloads).where(eq(botDownloads.id, id));
  return Response.json({ ok: true });
}
