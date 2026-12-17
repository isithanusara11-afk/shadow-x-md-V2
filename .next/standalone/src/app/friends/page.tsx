"use client";

import { useCallback, useEffect, useState } from "react";
import { Btn, Card, Field, Pill } from "@/components/ui";

type Friend = {
  id: number;
  name: string;
  phone: string;
  tag: string;
  note: string | null;
  autoReply: boolean;
};

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [tag, setTag] = useState("friend");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [bcText, setBcText] = useState("🐾 Shadow X MD online! අලුත් game repack ඕනෙනම් .fg <game name> type කරන්න 🎮");
  const [bcMsg, setBcMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/friends", { cache: "no-store" });
    const json = (await res.json()) as { friends: Friend[] };
    setFriends(json.friends ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = async () => {
    const res = await fetch("/api/friends", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, phone, tag, note }),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setMessage(json.ok ? "✅ Friend add වුනා!" : `⛔ ${json.error}`);
    if (json.ok) {
      setName("");
      setPhone("");
      setNote("");
      load();
    }
  };

  const remove = async (id: number) => {
    await fetch(`/api/friends?id=${id}`, { method: "DELETE" });
    load();
  };

  const toggle = async (f: Friend) => {
    await fetch("/api/friends", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: f.id, autoReply: !f.autoReply }),
    });
    load();
  };

  const broadcast = async () => {
    const res = await fetch("/api/bot", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "broadcast", text: bcText }),
    });
    const json = (await res.json()) as { ok: boolean; total?: number; sent?: number };
    setBcMsg(json.ok ? `📤 ${json.total} friends ලාට යවලා ${json.sent} දෙනෙක්ට deliver වුනා` : "⛔ failed");
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="glass glow rounded-3xl p-6">
        <h1 className="text-3xl font-black text-gradient">👥 Friends / Contacts</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          ඔයාගේ යාළුවෝගෙ numbers මෙතන save කරන්න. Bot එක මේ list එක use කරනවා auto reply + broadcast වලට.
          Friend කෙනෙක්ට bot එක යවන්න <code className="rounded bg-black/40 px-1 text-cyan-300">.addfriend 94771234567 Kasun</code> කියන්නත් පුළුවන්.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        <Card title="අලුත් friend කෙනෙක්" icon="➕">
          <div className="space-y-3">
            <Field label="Name" value={name} onChange={setName} placeholder="Kasun" />
            <Field label="Number" value={phone} onChange={setPhone} placeholder="94771234567" hint="94 + 7XXXXXXXX" />
            <Field label="Tag" value={tag} onChange={setTag} placeholder="friend / owner / vip" />
            <Field label="Note" value={note} onChange={setNote} placeholder="Game repack ගන්න යාළුවා" />
            <Btn onClick={add} disabled={phone.replace(/\D/g, "").length < 9}>💾 Add friend</Btn>
            {message && <p className="text-xs text-slate-300">{message}</p>}
          </div>
        </Card>

        <div className="space-y-5">
          <Card title="Friend list" icon="📋" subtitle={`${friends.length} දෙනෙක්`}>
            <ul className="scroll-thin max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {friends.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-black/25 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{f.name}</p>
                    <p className="truncate text-[11px] text-slate-400">📱 {f.phone}</p>
                    {f.note && <p className="truncate text-[11px] text-slate-500">{f.note}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Pill tone="violet">{f.tag}</Pill>
                    <button onClick={() => toggle(f)} className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px]">
                      auto {f.autoReply ? "✅" : "⛔"}
                    </button>
                    <button onClick={() => remove(f.id)} className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-200">
                      Del
                    </button>
                  </div>
                </li>
              ))}
              {friends.length === 0 && <li className="text-sm text-slate-500">List එක හිස් 🥲</li>}
            </ul>
          </Card>

          <Card title="Broadcast" icon="📣" subtitle="ඔක්කොම friends ලාට එක message එකක්">
            <textarea
              rows={3}
              value={bcText}
              onChange={(e) => setBcText(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-400/60"
            />
            <div className="mt-3 flex items-center gap-3">
              <Btn onClick={broadcast}>📤 Send to all</Btn>
              {bcMsg && <p className="text-xs text-slate-300">{bcMsg}</p>}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Broadcast එක WhatsApp socket එක connect වෙලා නැත්නම් panel mode එකේ තමයි තියෙන්නේ.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
