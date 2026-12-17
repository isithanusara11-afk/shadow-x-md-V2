"use client";

import { useCallback, useEffect, useState } from "react";
import { Btn, Card, Pill } from "@/components/ui";

type Event = {
  id: number;
  level: string;
  type: string;
  title: string;
  detail: string | null;
  createdAt: string;
};

export default function LogsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    const res = await fetch("/api/events", { cache: "no-store" });
    const json = (await res.json()) as { events: Event[] };
    setEvents(json.events ?? []);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const clear = async () => {
    await fetch("/api/events", { method: "DELETE" });
    load();
  };

  const shown = events.filter((e) => filter === "all" || e.type === filter);

  return (
    <div className="space-y-5 pb-10">
      <div className="glass glow flex flex-wrap items-center justify-between gap-3 rounded-3xl p-6">
        <div>
          <h1 className="text-3xl font-black text-gradient">📜 System Logs</h1>
          <p className="mt-1 text-sm text-slate-400">Bot එකේ හැම event එකක්ම — pair, message, command, fitgirl</p>
        </div>
        <Btn variant="ghost" onClick={clear}>🗑️ Clear logs</Btn>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "pair", "message", "command", "fitgirl", "system"].map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`rounded-xl border px-3 py-1.5 text-xs transition ${
              filter === t ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-100" : "border-white/10 bg-white/5 text-slate-300"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <Card>
        <ul className="space-y-2">
          {shown.map((e) => (
            <li key={e.id} className="rounded-2xl border border-white/8 bg-black/25 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone={e.level === "error" ? "rose" : e.level === "success" ? "green" : e.level === "warn" ? "amber" : "slate"}>
                  {e.level}
                </Pill>
                <Pill tone="violet">{e.type}</Pill>
                <span className="text-[11px] text-slate-500">{new Date(e.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-2 text-sm text-slate-100">{e.title}</p>
              {e.detail && <p className="mt-1 break-all text-[11px] text-slate-400">{e.detail}</p>}
            </li>
          ))}
          {shown.length === 0 && <li className="text-sm text-slate-500">Logs හිස් 🙌</li>}
        </ul>
      </Card>
    </div>
  );
}
