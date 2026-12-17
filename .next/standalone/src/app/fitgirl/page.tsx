"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Btn, Card, CopyBtn, Field, Pill } from "@/components/ui";

type Result = { title: string; url: string; image?: string; excerpt?: string };
type Host = { key: string; label: string; links: string[] };
type Game = {
  title: string;
  url: string;
  image?: string;
  originalSize?: string;
  repackSize?: string;
  magnet?: string;
  hosts: Host[];
  totalParts: number;
};
type Job = {
  ref: string;
  gameTitle: string;
  host: string;
  partCount: number;
  magnet: string | null;
};

export default function FitGirlPage() {
  return (
    <Suspense fallback={<div className="glass glow rounded-3xl p-6 text-sm text-slate-400">Loading downloader…</div>}>
      <FitGirlPanel />
    </Suspense>
  );
}

function FitGirlPanel() {
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [game, setGame] = useState<Game | null>(null);
  const [hostKey, setHostKey] = useState<string | null>(null);
  const [limit, setLimit] = useState(12);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [phone, setPhone] = useState("");
  const [sendMsg, setSendMsg] = useState<string | null>(null);

  const openGame = useCallback(async (url: string) => {
    setLoading(true);
    setError(null);
    setJob(null);
    setLimit(12);
    try {
      const res = await fetch(`/api/fitgirl?url=${encodeURIComponent(url)}`, { cache: "no-store" });
      const json = (await res.json()) as { ok: boolean; game?: Game; error?: string };
      if (!json.ok) throw new Error(json.error ?? "fetch failed");
      setGame(json.game ?? null);
      setHostKey(json.game?.hosts[0]?.key ?? null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/fitgirl?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      const json = (await res.json()) as { ok: boolean; results?: Result[]; error?: string };
      if (!json.ok) throw new Error(json.error ?? "search failed");
      setResults(json.results ?? []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const url = params.get("url");
    if (url) void openGame(url);
    else {
      void fetch("/api/fitgirl?pop=1", { cache: "no-store" })
        .then((r) => r.json())
        .then((j: { results?: Result[] }) => setResults(j.results ?? []))
        .catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const host = game?.hosts.find((h) => h.key === hostKey) ?? game?.hosts[0];
  const visible = host?.links.slice(0, limit) ?? [];

  const createJob = async () => {
    if (!game || !host) return;
    setLoading(true);
    try {
      const res = await fetch("/api/fitgirl", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: game.url, title: game.title, hostKey: host.key }),
      });
      const json = (await res.json()) as { ok: boolean; job?: Job; error?: string };
      if (!json.ok) throw new Error(json.error ?? "job failed");
      setJob(json.job ?? null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const sendToWa = async () => {
    if (!game || !phone.trim()) return;
    setSendMsg(null);
    const res = await fetch("/api/bot", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "raw",
        to: phone.replace(/\D/g, ""),
        text:
          `🎮 *${game.title}*\n\n📦 Repack: ${game.repackSize ?? "?"}\n🔗 Host: ${host?.label} (${host?.links.length} parts)\n\n` +
          visible.map((l, i) => `${i + 1}. ${l}`).join("\n") +
          `\n\n⚡ Shadow X MD`,
      }),
    });
    const json = (await res.json()) as { ok: boolean; mode?: string; error?: string };
    setSendMsg(
      json.ok
        ? json.mode === "wa"
          ? "✅ WhatsApp එකට යවලා දුන්නා!"
          : "⚠️ Bot එක WhatsApp එකට link කරලා නෑ — panel mode එකේ save වුනා. /pair ගිහා pair කරන්න."
        : `⛔ ${json.error ?? "failed"}`,
    );
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="glass glow rounded-3xl p-6">
        <h1 className="text-3xl font-black text-gradient">🎮 FitGirl Repack Downloader</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Game name එක type කරන්න → Shadow X MD FitGirl site එකෙන් search කරලා, direct download parts (DataNodes /
          FuckingFast / FileKeeper) + torrent magnet ගෙනා දෙනවා. 📦
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search(query)}
            placeholder="Search: gta 5, elden ring, spiderman…"
            className="flex-1 rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/60"
          />
          <Btn onClick={() => search(query)} disabled={loading || !query.trim()}>
            {loading ? "⏳ හොයනවා…" : "🔍 Search"}
          </Btn>
        </div>
        {error && <p className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">⚠️ {error}</p>}
      </div>

      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <Card title="Results" icon="🎯" subtitle={`${results.length} games`}>
          <ul className="scroll-thin max-h-[560px] space-y-2 overflow-y-auto pr-1">
            {results.map((r) => (
              <li key={r.url}>
                <button
                  onClick={() => openGame(r.url)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    game?.url === r.url
                      ? "border-cyan-400/40 bg-cyan-500/10"
                      : "border-white/8 bg-black/25 hover:border-violet-400/40 hover:bg-white/5"
                  }`}
                >
                  <p className="text-sm font-medium text-slate-100">🎮 {r.title}</p>
                  {r.excerpt && <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{r.excerpt}</p>}
                </button>
              </li>
            ))}
            {results.length === 0 && !loading && <li className="text-sm text-slate-500">Search කරලා game එකක් select කරන්න.</li>}
          </ul>
        </Card>

        <div className="space-y-5">
          {!game && (
            <Card title="Game එකක් select කරන්න" icon="🐾" subtitle="පහළ results list එකෙන් එකක් ඔබන්න">
              <p className="text-sm text-slate-400">
                Bot එක FitGirl post එකෙන් parts list එක, sizes, magnet link සහ mirror hosts ඔක්කොම ගෙනත් දෙනවා.
                ඊට පස්සේ <b>.bat download script</b> එකක් හදලා දෙනවා (aria2 / IDM වලට).
              </p>
            </Card>
          )}

          {game && (
            <>
              <Card>
                <div className="flex flex-col gap-4 md:flex-row">
                  {game.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={game.image} alt={game.title} className="h-40 w-auto rounded-2xl border border-white/10 object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-bold text-white">{game.title}</h2>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Pill tone="violet">📦 Repack: {game.repackSize ?? "?"}</Pill>
                      <Pill tone="cyan">💿 Original: {game.originalSize ?? "?"}</Pill>
                      <Pill tone="green">🧩 {game.totalParts} parts</Pill>
                      <Pill tone="amber">🪞 {game.hosts.length} hosts</Pill>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={game.url} target="_blank" rel="noreferrer">
                        <Btn variant="ghost">🌐 Open FitGirl page</Btn>
                      </a>
                      <Btn onClick={createJob} disabled={loading}>⬇️ Download job හදන්න</Btn>
                      {game.magnet && <CopyBtn text={game.magnet} label="Magnet" />}
                    </div>
                  </div>
                </div>
              </Card>

              <Card
                title="Download Parts"
                icon="🧩"
                subtitle={host ? `${host.label} — ${host.links.length} parts` : "no direct links"}
              >
                {game.hosts.length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {game.hosts.map((h) => (
                      <button
                        key={h.key}
                        onClick={() => {
                          setHostKey(h.key);
                          setLimit(12);
                        }}
                        className={`rounded-xl border px-3 py-2 text-xs transition ${
                          host?.key === h.key
                            ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-100"
                            : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        🔗 {h.label} ({h.links.length})
                      </button>
                    ))}
                  </div>
                )}

                <ol className="scroll-thin max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
                  {visible.map((link, i) => (
                    <li key={link} className="flex items-center gap-2 rounded-xl border border-white/5 bg-black/25 p-2.5">
                      <span className="w-8 shrink-0 text-center text-xs font-bold text-violet-300">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-[11px] text-slate-300">{link}</span>
                      <CopyBtn text={link} />
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-cyan-200"
                      >
                        ⬇️
                      </a>
                    </li>
                  ))}
                </ol>

                <div className="mt-4 flex flex-wrap gap-2">
                  {host && limit < host.links.length && (
                    <Btn variant="ghost" onClick={() => setLimit((v) => v + 24)}>⏭️ ඊළඟ 24</Btn>
                  )}
                  {host && <CopyBtn text={host.links.slice(0, limit).join("\n")} label={`Copy ${visible.length} links`} />}
                  {host && (
                    <a
                      download
                      href={`data:text/plain;charset=utf-8,${encodeURIComponent(host.links.join("\n"))}`}
                      className="rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/10"
                    >
                      📄 .txt save
                    </a>
                  )}
                </div>
              </Card>

              <Card title="Bot එකෙන් යවන්න / Job" icon="📨" subtitle="friend ගෙ number එකට parts list එක WhatsApp එකෙන් යවන්න">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-3">
                    <Field label="WhatsApp Number" value={phone} onChange={setPhone} placeholder="94771234567" hint="country code එක්ක" />
                    <Btn onClick={sendToWa} disabled={!phone.trim()}>📨 Number එකට යවන්න</Btn>
                    {sendMsg && <p className="text-xs text-slate-300">{sendMsg}</p>}
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                    {job ? (
                      <>
                        <p className="text-xs uppercase tracking-widest text-slate-400">Download job</p>
                        <p className="mt-1 truncate text-sm text-white">{job.gameTitle}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Pill tone="cyan">{job.host}</Pill>
                          <Pill tone="green">{job.partCount} parts</Pill>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <a href={`/api/fitgirl?ref=${job.ref}&format=script`}>
                            <Btn>⬇️ aria2 .bat script</Btn>
                          </a>
                          <CopyBtn text={job.ref} label={`ref ${job.ref}`} />
                        </div>
                        <p className="mt-2 text-[11px] text-slate-500">
                          Script එක run කරන්න aria2 install කරන්න ඕන (choco install aria2) — නැත්නම් IDM වලට links paste කරන්න.
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-slate-500">
                        “Download job හදන්න” ඔබලා .bat script එක ගන්න — එක part ගාලේ auto download වෙනවා.
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
