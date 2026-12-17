"use client";

import { useState } from "react";

export function Card({
  children,
  className = "",
  title,
  subtitle,
  icon,
}: {
  children?: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  icon?: string;
}) {
  return (
    <section className={`glass glow rounded-3xl p-5 ${className}`}>
      {(title || subtitle) && (
        <header className="mb-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            {icon && <span>{icon}</span>}
            <span className="text-gradient">{title}</span>
          </h2>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Btn({
  children,
  onClick,
  variant = "primary",
  disabled,
  className = "",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger" | "success";
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const styles: Record<string, string> = {
    primary:
      "bg-gradient-to-r from-violet-600 to-cyan-500 text-white hover:brightness-110 shadow-lg shadow-violet-900/30",
    ghost: "border border-white/12 bg-white/5 text-slate-200 hover:bg-white/10",
    danger: "border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25",
    success: "bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-900 font-semibold hover:brightness-110",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/25"
      />
      {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

export function Area({
  label,
  value,
  onChange,
  placeholder,
  rows = 5,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm leading-relaxed text-white outline-none placeholder:text-slate-600 focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/25"
      />
    </label>
  );
}

export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: string }) {
  const tones: Record<string, string> = {
    slate: "border-white/10 bg-white/5 text-slate-300",
    violet: "border-violet-400/30 bg-violet-500/15 text-violet-200",
    green: "border-emerald-400/30 bg-emerald-500/15 text-emerald-200",
    amber: "border-amber-400/30 bg-amber-500/15 text-amber-100",
    rose: "border-rose-400/30 bg-rose-500/15 text-rose-200",
    cyan: "border-cyan-400/30 bg-cyan-500/15 text-cyan-100",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${tones[tone] ?? tones.slate}`}>
      {children}
    </span>
  );
}

export function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          /* ignore */
        }
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 transition hover:bg-white/10"
    >
      {done ? "✅ Copied" : `📋 ${label}`}
    </button>
  );
}

export function statusTone(status: string): string {
  if (status === "connected") return "green";
  if (status === "pairing" || status === "qr" || status === "connecting") return "amber";
  if (status === "error") return "rose";
  return "slate";
}
