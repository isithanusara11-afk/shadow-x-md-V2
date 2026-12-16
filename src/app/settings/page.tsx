"use client";

import { useCallback, useEffect, useState } from "react";
import { Area, Btn, Card, Field, Pill } from "@/components/ui";

type Settings = Record<string, string>;

export default function SettingsPage() {
  const [s, setS] = useState<Settings>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [aiProvider, setAiProvider] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    const [st, bot] = await Promise.all([
      fetch("/api/settings", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/bot", { cache: "no-store" }).then((r) => r.json()),
    ]);
    setS((st as { settings: Settings }).settings ?? {});
    setAiProvider(Boolean((bot as { bot?: { ai?: boolean } }).bot?.ai));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (k: string, v: string) => setS({ ...s, [k]: v });

  const save = async () => {
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(s),
    });
    const json = (await res.json()) as { ok: boolean; settings: Settings };
    setS(json.settings ?? s);
    setMsg("✅ Settings save වුනා — bot එක දැන් මේ අගයන් use කරනවා.");
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="glass glow rounded-3xl p-6">
        <h1 className="text-3xl font-black text-gradient">🧠 Bot Settings</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Bot එකේ නම, owner, prefix, welcome text — ඔක්කොම මෙතනින් change කරන්න. AI layer එක environment key එකක්
          (OPENAI_API_KEY / GEMINI_API_KEY / GROQ_API_KEY) තියෙනවා නම් auto on වෙනවා.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Pill tone={aiProvider ? "green" : "rose"}>🧠 AI provider: {aiProvider ? "detected" : "no key"}</Pill>
          <Pill tone="cyan">prefix: {s.prefix ?? "."}</Pill>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Identity" icon="🐾">
          <div className="space-y-3">
            <Field label="Bot name" value={s.botName ?? ""} onChange={(v) => set("botName", v)} />
            <Field label="Owner name" value={s.ownerName ?? ""} onChange={(v) => set("ownerName", v)} />
            <Field label="Command prefix" value={s.prefix ?? "."} onChange={(v) => set("prefix", v)} hint="උදා: . ! #" />
            <Field label="Footer" value={s.footer ?? ""} onChange={(v) => set("footer", v)} />
          </div>
        </Card>

        <Card title="Behaviour" icon="⚙️">
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 p-3">
              <div>
                <p className="text-sm text-white">AI replies</p>
                <p className="text-[11px] text-slate-400">unknown command එකක් ආවොත් AI එකෙන් reply කරනවා</p>
              </div>
              <button
                onClick={() => set("aiEnabled", s.aiEnabled === "true" ? "false" : "true")}
                className={`h-8 w-14 rounded-full border transition ${
                  s.aiEnabled === "true" ? "border-emerald-400/40 bg-emerald-500/30" : "border-white/10 bg-white/10"
                }`}
              >
                <span className={`block h-6 w-6 rounded-full bg-white transition-transform ${s.aiEnabled === "true" ? "translate-x-7" : "translate-x-1"}`} />
              </button>
            </div>
            <Area label="Welcome text ({name} = user name)" value={s.welcomeText ?? ""} onChange={(v) => set("welcomeText", v)} rows={6} />
            <div className="flex items-center gap-3">
              <Btn onClick={save}>💾 Save settings</Btn>
              {msg && <p className="text-xs text-slate-300">{msg}</p>}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
