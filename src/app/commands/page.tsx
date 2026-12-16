"use client";

import { useCallback, useEffect, useState } from "react";
import { Area, Btn, Card, Field, Pill } from "@/components/ui";

type Button = { id: string; text: string; url?: string };
type Command = {
  id: number;
  pattern: string;
  category: string;
  description: string | null;
  replyText: string;
  footer: string | null;
  buttons: Button[] | null;
  enabled: boolean;
  usageCount: number;
};

const EMPTY = { pattern: "", category: "general", description: "", replyText: "", footer: "", buttons: [] as Button[] };

export default function CommandsPage() {
  const [list, setList] = useState<Command[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [btnText, setBtnText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/commands", { cache: "no-store" });
    const json = (await res.json()) as { commands: Command[] };
    setList(json.commands ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/commands", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          pattern: form.pattern,
          category: form.category,
          description: form.description,
          replyText: form.replyText,
          footer: form.footer,
          buttons: form.buttons,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "save failed");
      setForm({ ...EMPTY });
      setBtnText("");
      setMessage("✅ Command එක save වුනා! WhatsApp එකේ ඕනෙකුට type කරලා test කරන්න.");
      await load();
    } catch (err) {
      setMessage(`⛔ ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (cmd: Command) => {
    await fetch("/api/commands", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: cmd.id, enabled: !cmd.enabled }),
    });
    load();
  };

  const remove = async (id: number) => {
    await fetch(`/api/commands?id=${id}`, { method: "DELETE" });
    load();
  };

  const addBtn = () => {
    if (!btnText.trim() || form.buttons.length >= 3) return;
    const id = btnText.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 24) || `btn${form.buttons.length + 1}`;
    setForm({ ...form, buttons: [...form.buttons, { id, text: btnText.trim() }] });
    setBtnText("");
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="glass glow rounded-3xl p-6">
        <h1 className="text-3xl font-black text-gradient">🧩 Button Command Builder</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          මෙතනින් ඔයාගේම commands හදන්න පුළුවන් — pattern එකක් (උදා <code className="rounded bg-black/40 px-1 text-cyan-300">.rules</code>) + reply text එකක් +
          <b> WhatsApp buttons 3ක්</b>. Save කරාම bot එක auto reply කනවා 🐾
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_420px]">
        <Card title="අලුත් command එකක් හදන්න" icon="✍️">
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Pattern" value={form.pattern} onChange={(v) => setForm({ ...form, pattern: v })} placeholder=".rules" hint=". එකෙන් පටන් ගන්න" />
              <Field label="Category" value={form.category} onChange={(v) => setForm({ ...form, category: v })} placeholder="general" />
            </div>
            <Field label="Description" value={form.description} onChange={(v) => setForm({ ...form, description: v })} placeholder="Group rules card" />
            <Area label="Reply text" value={form.replyText} onChange={(v) => setForm({ ...form, replyText: v })} placeholder="📜 *Group Rules*&#10;&#10;1️⃣ Spam කරන්න එපා…" rows={7} />
            <Field label="Footer (optional)" value={form.footer} onChange={(v) => setForm({ ...form, footer: v })} placeholder="⚡ Shadow X MD" />

            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Buttons (max 3)</p>
              <div className="mt-2 flex gap-2">
                <input
                  value={btnText}
                  onChange={(e) => setBtnText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addBtn()}
                  placeholder="📜 Menu"
                  className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-400/60"
                />
                <Btn onClick={addBtn} disabled={form.buttons.length >= 3}>＋ Add</Btn>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {form.buttons.map((b, i) => (
                  <span key={`${b.id}-${i}`} className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs text-violet-100">
                    🔘 {b.text}
                    <button
                      onClick={() => setForm({ ...form, buttons: form.buttons.filter((_, idx) => idx !== i) })}
                      className="text-rose-300"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Btn onClick={save} disabled={busy || !form.pattern.trim() || !form.replyText.trim()}>💾 Save command</Btn>
              {message && <p className="text-xs text-slate-300">{message}</p>}
            </div>
          </div>
        </Card>

        <Card title="Saved commands" icon="📂" subtitle={`${list.length} commands`}>
          <ul className="scroll-thin max-h-[620px] space-y-2 overflow-y-auto pr-1">
            {list.map((c) => (
              <li key={c.id} className="rounded-2xl border border-white/8 bg-black/25 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-sm text-cyan-300">{c.pattern}</p>
                  <div className="flex items-center gap-2">
                    <Pill tone={c.enabled ? "green" : "rose"}>{c.enabled ? "on" : "off"}</Pill>
                    <button onClick={() => toggle(c)} className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px]">
                      {c.enabled ? "Disable" : "Enable"}
                    </button>
                    <button onClick={() => remove(c.id)} className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-200">
                      Del
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-[12px] text-slate-300">{c.replyText}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(c.buttons ?? []).map((b) => (
                    <span key={b.id} className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                      🔘 {b.text}
                    </span>
                  ))}
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">
                    used {c.usageCount}×
                  </span>
                </div>
              </li>
            ))}
            {list.length === 0 && <li className="text-sm text-slate-500">තවම commands නෑ.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
