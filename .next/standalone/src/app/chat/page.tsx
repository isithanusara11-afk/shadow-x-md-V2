"use client";

import { useEffect, useRef, useState } from "react";
import { Btn, Card, Pill } from "@/components/ui";

type Button = { id: string; text: string };
type Msg = {
  id: number;
  senderName: string;
  body: string;
  direction: "in" | "out";
  buttons: Button[] | null;
  imageUrl?: string | null;
  createdAt: string;
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"panel" | "wa">("panel");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const load = async () => {
    const res = await fetch("/api/chat", { cache: "no-store" });
    const json = (await res.json()) as { messages: Msg[] };
    setMessages(json.messages ?? []);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const send = async (value?: string) => {
    const body = (value ?? text).trim();
    if (!body || busy) return;
    setBusy(true);
    setText("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: body }),
      });
      const json = (await res.json()) as { mode?: "panel" | "wa"; error?: string };
      if (json.mode) setMode(json.mode);
    } finally {
      setBusy(false);
      await load();
    }
  };

  const clear = async () => {
    await fetch("/api/chat", { method: "DELETE" });
    setMessages([]);
  };

  return (
    <div className="space-y-4 pb-10">
      <div className="glass glow rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-black text-gradient">💬 Bot Test Chat</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              WhatsApp chat එකක් වගේම. <code className="rounded bg-black/40 px-1.5 py-0.5 text-cyan-300">.menu</code>,{" "}
              <code className="rounded bg-black/40 px-1.5 py-0.5 text-cyan-300">.fg elden ring</code> වගේ commands දීලා
              bot එක buttons එක්ක reply කරනවද බලන්න. Buttons ඔබන්නත් පුළුවන් 👇
            </p>
          </div>
          <div className="flex gap-2">
            <Pill tone={mode === "wa" ? "green" : "amber"}>{mode === "wa" ? "WhatsApp live" : "Panel mode"}</Pill>
            <Btn variant="ghost" onClick={clear}>🗑️ Clear</Btn>
          </div>
        </div>
      </div>

      <Card className="!p-0 overflow-hidden">
        <div className="flex items-center gap-3 border-b border-white/10 bg-black/40 px-4 py-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-lg">🐾</div>
          <div>
            <p className="text-sm font-semibold text-white">Shadow X MD</p>
            <p className="text-[11px] text-emerald-300">online · button bot</p>
          </div>
        </div>

        <div className="scroll-thin h-[52vh] space-y-3 overflow-y-auto bg-[#0b141a] p-4">
          {messages.length === 0 && (
            <p className="mt-16 text-center text-sm text-slate-500">
              Chat එක හිස්. <b>.menu</b> type කරලා පටන් ගන්න 😎
            </p>
          )}
          {messages.map((m) => {
            const out = m.direction === "out";
            return (
              <div key={m.id} className={`flex ${out ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${out ? "msg-out" : "msg-in"}`}>
                  <p className="text-[10px] uppercase tracking-wide text-white/50">{out ? "Shadow X MD" : m.senderName}</p>
                  <p className="mt-1 text-white/95">{m.body}</p>
                  {m.buttons && m.buttons.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      {m.buttons.map((b) => (
                        <button
                          key={`${m.id}-${b.id}`}
                          onClick={() => send(b.id)}
                          className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                        >
                          {b.text}
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="mt-1 text-right text-[9px] text-white/40">
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        <div className="flex items-center gap-2 border-t border-white/10 bg-black/50 p-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Message එකක් type කරන්න… ( .fg elden ring )"
            className="flex-1 rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-emerald-400/50"
          />
          <Btn onClick={() => send()} disabled={busy || !text.trim()} variant="success">
            {busy ? "…" : "➤"}
          </Btn>
        </div>
      </Card>

      <Card title="Quick commands" icon="⚡" subtitle="මේවා ඔබන්න → bot එක auto reply කරනවා">
        <div className="flex flex-wrap gap-2">
          {[".menu", ".fg elden ring", ".fgpop", ".owner", ".time", ".joke", ".ai sinhalen game download karanne kohomada", ".friends", ".addfriend 94771234567 Kasun"].map((c) => (
            <button
              key={c}
              onClick={() => send(c)}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200 transition hover:border-cyan-400/40 hover:text-cyan-200"
            >
              {c}
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
