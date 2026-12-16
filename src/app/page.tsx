"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Btn, Card, Pill, statusTone } from "@/components/ui";

type BotData = {
  bot?: { name: string; tagline: string; ai: boolean };
  status?: {
    status: string;
    phone: string | null;
    pairingCode: string | null;
    hasSocket: boolean;
    lastError: string | null;
  };
  stats?: {
    commands: number;
    friends: number;
    downloads: number;
    messages: number;
    events: number;
  };
};

type Event = { id: number; level: string; type: string; title: string; detail: string | null; createdAt: string };
type Result = { title: string; url: string };

export default function DashboardPage() {
  const [data, setData] = useState<BotData>({});
  const [events, setEvents] = useState<Event[]>([]);
  const [popular, setPopular] = useState<Result[]>([]);

  useEffect(() => {
    const load = async () => {
      const [b, e] = await Promise.all([
        fetch("/api/bot", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
        fetch("/api/events", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      ]);
      setData(b);
      setEvents(e.events?.slice(0, 7) ?? []);
    };
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    fetch("/api/fitgirl?pop=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((p) => setPopular(p.results ?? []))
      .catch(() => undefined);
  }, []);

  const status = data.status?.status ?? "loading";
  const s = data.stats;

  return (
    <div className="space-y-5 pb-10">
      <section className="glass glow relative overflow-hidden rounded-3xl p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <Pill tone="violet">🐾 AI + Baileys MD · Button Bot</Pill>
            <h1 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">
              <span className="text-gradient">SHADOW X MD</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
              ඔයාගේ WhatsApp bot එක 🐾 — number pair කරලා friend ලාව add කරන්න, button commands හදන්න, ඒ වගේම
              <span className="text-cyan-300"> FitGirl repacks</span> වලින් game parts download කරන්නත් පුළුවන්.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/pair"><Btn>📱 Number Link කරන්න</Btn></Link>
              <Link href="/fitgirl"><Btn variant="ghost">🎮 FitGirl Downloader</Btn></Link>
              <Link href="/chat"><Btn variant="ghost">💬 Bot Test කරන්න</Btn></Link>
              <a href="/downloads/shadow-x-md.zip" download>
                <Btn variant="success">⬇️ Full Code ZIP (128K)</Btn>
              </a>
            </div>
          </div>

          <div className="glass-strong w-full max-w-[260px] rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">Live status</div>
            <div className="mt-2 flex items-center gap-2">
              <span className={`live-dot h-3 w-3 rounded-full ${status === "connected" ? "bg-emerald-400" : status === "error" ? "bg-rose-400" : status === "loading" ? "bg-slate-500" : "bg-amber-400"}`} />
              <span className="text-lg font-bold capitalize text-white">{status}</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {data.status?.phone ? `📱 ${data.status.phone}` : "📱 Number link කරලා නෑ"}
            </p>
            {data.status?.pairingCode && (
              <p className="mt-3 rounded-xl bg-black/40 p-2 text-center text-lg tracking-[0.35em] text-cyan-300">
                {data.status.pairingCode}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Pill tone={data.bot?.ai ? "green" : "slate"}>🧠 AI {data.bot?.ai ? "ON" : "OFF"}</Pill>
              <Pill tone={statusTone(status)}>Socket: {data.status?.hasSocket ? "live" : "idle"}</Pill>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {[
          { label: "Commands", value: s?.commands ?? 0, icon: "🧩" },
          { label: "Friends", value: s?.friends ?? 0, icon: "👥" },
          { label: "Game Jobs", value: s?.downloads ?? 0, icon: "🎮" },
          { label: "Messages", value: s?.messages ?? 0, icon: "💬" },
          { label: "Log Events", value: s?.events ?? 0, icon: "📜" },
        ].map((item) => (
          <div key={item.label} className="glass rounded-2xl p-4 text-center">
            <p className="text-2xl">{item.icon}</p>
            <p className="mt-1 text-2xl font-bold text-white">{item.value}</p>
            <p className="text-[11px] uppercase tracking-wide text-slate-400">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Activity Feed" icon="⚡" subtitle="Bot eka මොනවද කරන්නේ — live log">
          <ul className="space-y-2">
            {events.length === 0 && <li className="text-sm text-slate-500">තවම events නෑ. Bot එකක් test කරලා බලන්න 😎</li>}
            {events.map((ev) => (
              <li key={ev.id} className="flex items-start gap-3 rounded-xl border border-white/5 bg-black/25 p-3">
                <span className="text-sm">
                  {ev.level === "error" ? "⛔" : ev.level === "success" ? "✅" : ev.level === "warn" ? "⚠️" : "•"}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-200">{ev.title}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {ev.detail ?? ""} · {new Date(ev.createdAt).toLocaleTimeString()}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Popular Repacks" icon="🔥" subtitle="FitGirl eken දැන් hot games — ඔබලා parts ගන්න">
          <ul className="space-y-2">
            {popular.length === 0 && <li className="text-sm text-slate-500">Loading popular games…</li>}
            {popular.map((g) => (
              <li key={g.url} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-black/25 p-3">
                <Link href="/fitgirl" className="min-w-0 flex-1 truncate text-sm text-slate-200 hover:text-cyan-300">
                  🎮 {g.title}
                </Link>
                <Link href={`/fitgirl?url=${encodeURIComponent(g.url)}`} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-cyan-200">
                  Parts →
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
