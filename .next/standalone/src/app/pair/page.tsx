"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Btn, Card, CopyBtn, Field, Pill, statusTone } from "@/components/ui";

type Status = {
  status: string;
  phone: string | null;
  pairingCode: string | null;
  qr: string | null;
  lastError: string | null;
  hasSocket: boolean;
};

export default function PairPage() {
  return (
    <Suspense fallback={<div className="glass glow rounded-3xl p-6 text-sm text-slate-400">Loading pair panel…</div>}>
      <PairPanel />
    </Suspense>
  );
}

function PairPanel() {
  const params = useSearchParams();
  const prefill = params.get("phone") ?? "";
  const [phone, setPhone] = useState(prefill);
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/bot", { cache: "no-store" });
    const json = (await res.json()) as { status: Status };
    setStatus(json.status);
    if (!phone && json.status?.phone) setPhone(json.status.phone);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const act = async (action: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/bot", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, phone: phone.replace(/\D/g, "") }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; status?: Status };
      if (!json.ok && json.error) setError(json.error);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const st = status?.status ?? "idle";

  return (
    <div className="space-y-5 pb-10">
      <div className="glass glow rounded-3xl p-6">
        <h1 className="text-3xl font-black text-gradient">📱 Pair / Link Device</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          ඔයාගේ නම්, ඔයාගේ <b>friend ගෙ</b> නම් — ඕනම WhatsApp number එකක් link කරන්න පුළුවන්. Number එක දෙන්න
          (country code එක්ක, <span className="text-cyan-300">+94 නෙවෙයි 94</span>), ඊට පස්සේ WhatsApp →
          <b> Linked devices → Link with phone number</b> ගිහා code එක දාන්න.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Pill tone={statusTone(st)}>status: {st}</Pill>
          {status?.phone && <Pill tone="green">📱 {status.phone}</Pill>}
          {status?.hasSocket && <Pill tone="cyan">socket live</Pill>}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Number එක දෙන්න" icon="🔗" subtitle="Pairing code + QR දෙකම ලැබෙනවා">
          <div className="space-y-4">
            <Field
              label="WhatsApp Number"
              value={phone}
              onChange={setPhone}
              placeholder="94771234567"
              hint="උදා: Sri Lanka 947XXXXXXXXX · India 91XXXXXXXXXX"
            />
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => act("pair")} disabled={busy || phone.replace(/\D/g, "").length < 9}>
                {busy ? "⏳ බලනවා…" : "🔑 Pairing Code ගන්න"}
              </Btn>
              <Btn variant="ghost" onClick={() => act("connect")} disabled={busy}>
                📷 QR එක ගන්න
              </Btn>
              <Btn variant="danger" onClick={() => act("logout")} disabled={busy}>
                🚪 Logout
              </Btn>
            </div>
            {error && <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">⚠️ {error}</p>}
            {error && /rate-overlimit/i.test(error) && (
              <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
                💡 QR එකට යන්න: “📷 QR එක ගන්න” ඔබලා WhatsApp → Linked devices → Link a device ගිහා scan කරන්න.
                ඒක දැන්ම වැඩ කරනවා ⚡
              </p>
            )}
            {status?.lastError && <p className="text-[11px] text-amber-300">socket: {status.lastError}</p>}

            {status?.pairingCode && (
              <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-4 text-center">
                <p className="text-[11px] uppercase tracking-widest text-cyan-300">Pairing code</p>
                <p className="mt-2 text-3xl font-black tracking-[0.4em] text-white">{status.pairingCode}</p>
                <div className="mt-3 flex justify-center"><CopyBtn text={status.pairingCode} label="Copy code" /></div>
              </div>
            )}
          </div>
        </Card>

        <Card title="QR එක scan කරන්න" icon="📷" subtitle="නැත්නමි code එක use කරන්න — දෙකම ok">
          <div className="grid min-h-[220px] place-items-center rounded-2xl bg-black/40 p-4">
            {status?.qr ? (
              <div className="w-full max-w-[260px] rounded-2xl bg-white p-3" dangerouslySetInnerHTML={{ __html: status.qr }} />
            ) : (
              <p className="text-center text-xs text-slate-500">
                QR එක මෙතන පේනවා.<br />“📷 QR එක ගන්න” ඔබන්න, ඊට පස්සේ WhatsApp → Linked devices → Link a device.
              </p>
            )}
          </div>
          <ol className="mt-4 space-y-1.5 text-xs leading-relaxed text-slate-400">
            <li>1️⃣ WhatsApp open කරන්න → Settings → Linked devices</li>
            <li>2️⃣ “Link with phone number instead” select කරන්න</li>
            <li>3️⃣ මෙතන code එක දාන්න → Shadow X MD ලයිව් වෙනවා ⚡</li>
          </ol>
        </Card>
      </div>
    </div>
  );
}
