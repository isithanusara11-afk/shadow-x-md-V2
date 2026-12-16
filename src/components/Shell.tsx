"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "Dashboard", icon: "🏠" },
  { href: "/pair", label: "Pair / Link", icon: "📱" },
  { href: "/fitgirl", label: "FitGirl Games", icon: "🎮" },
  { href: "/chat", label: "Chat Test", icon: "💬" },
  { href: "/commands", label: "Commands", icon: "🧩" },
  { href: "/friends", label: "Friends", icon: "👥" },
  { href: "/settings", label: "Settings", icon: "🧠" },
  { href: "/code", label: "Full Code", icon: "💻" },
  { href: "/logs", label: "Logs", icon: "📜" },
];

type StatusResponse = {
  status?: { status?: string; phone?: string | null; pairingCode?: string | null };
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState<{ status: string; phone: string | null }>({
    status: "loading",
    phone: null,
  });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/bot", { cache: "no-store" });
        const json = (await res.json()) as StatusResponse;
        if (!alive) return;
        setLive({
          status: json.status?.status ?? "unknown",
          phone: json.status?.phone ?? null,
        });
      } catch {
        /* ignore */
      }
    };
    load();
    const t = setInterval(load, 7000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [pathname]);

  const color =
    live.status === "connected"
      ? "bg-emerald-400"
      : live.status === "pairing" || live.status === "qr" || live.status === "connecting"
        ? "bg-amber-400"
        : live.status === "error"
          ? "bg-rose-400"
          : "bg-slate-500";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1500px] gap-0 px-3 py-4 md:px-6">
      <aside
        className={`glass-strong glow fixed inset-y-3 left-3 z-40 w-[248px] shrink-0 flex-col rounded-3xl p-4 transition-transform md:static md:flex ${
          open ? "flex" : "hidden md:flex"
        }`}
      >
        <div className="flex items-center gap-3 px-1 py-2">
          <div className="float-slow grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-xl shadow-lg">
            🐾
          </div>
          <div className="leading-tight">
            <p className="text-[15px] font-bold tracking-wide text-gradient">SHADOW X MD</p>
            <p className="text-[11px] text-slate-400">WhatsApp Bot Panel</p>
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-white/10 bg-black/30 p-3">
          <div className="flex items-center gap-2 text-xs">
            <span className={`live-dot h-2 w-2 rounded-full ${color}`} />
            <span className="font-semibold capitalize text-slate-200">{live.status}</span>
          </div>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            {live.phone ? `📱 ${live.phone}` : "number link නෑ"}
          </p>
        </div>

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto scroll-thin">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-gradient-to-r from-violet-600/40 to-cyan-500/20 font-semibold text-white shadow-inner"
                    : "text-slate-300 hover:bg-white/5"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="mt-3 rounded-xl bg-black/30 p-3 text-[10px] leading-relaxed text-slate-500">
          ⚡ Powered by Baileys MD · FitGirl scraper · Button commands
        </p>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="glass mb-4 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 md:hidden">
          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm"
          >
            ☰ Menu
          </button>
          <span className="text-sm font-bold text-gradient">SHADOW X MD</span>
          <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
        </header>
        {children}
      </main>
    </div>
  );
}
