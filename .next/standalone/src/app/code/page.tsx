"use client";

import { useEffect, useMemo, useState } from "react";
import { Btn, Card, CopyBtn, Pill } from "@/components/ui";

type CodeFile = { path: string; content: string; size: number };

export default function CodePage() {
  const [files, setFiles] = useState<CodeFile[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [copiedAll, setCopiedAll] = useState(false);

  useEffect(() => {
    fetch("/api/code", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { files?: CodeFile[] }) => {
        setFiles(j.files ?? []);
        setSelected(j.files?.[0]?.path ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => files.filter((f) => f.path.toLowerCase().includes(query.toLowerCase())),
    [files, query],
  );

  const current = files.find((f) => f.path === selected) ?? null;
  const totalSize = files.reduce((a, f) => a + f.size, 0);

  const copyAll = async () => {
    const all = files
      .map((f) => `\n\n// ${"=".repeat(60)}\n// FILE: ${f.path}\n// ${"=".repeat(60)}\n\n${f.content}`)
      .join("");
    try {
      await navigator.clipboard.writeText(all);
    } catch {
      /* ignore */
    }
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1800);
  };

  const grouped = useMemo(() => {
    const map = new Map<string, CodeFile[]>();
    for (const f of filtered) {
      const folder = f.path.includes("/") ? f.path.split("/").slice(0, -1).join("/") : "(root)";
      if (!map.has(folder)) map.set(folder, []);
      map.get(folder)!.push(f);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <div className="space-y-5 pb-10">
      <div className="glass glow rounded-3xl p-6">
        <h1 className="text-3xl font-black text-gradient">💻 Full Code — Shadow X MD</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          මම හදපු <b>ඔක්කොම code එක</b> මෙතන තියෙනවා. File එකක් select කරලා copy කරන්න, නැත්නම්
          <b> Copy All</b> ඔබලා ඔක්කොම එක පාරටම copy කරන්න. Zip එකක් ඕනෙනම් dashboard එකේ green button එක තියෙනවා.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Pill tone="violet">📁 {files.length} files</Pill>
          <Pill tone="cyan">📏 {(totalSize / 1024).toFixed(0)} KB</Pill>
          <Btn onClick={copyAll} disabled={files.length === 0}>
            {copiedAll ? "✅ ඔක්කොම copy වුනා!" : "📋 Copy All Code"}
          </Btn>
          <a href="/downloads/shadow-x-md.zip" download>
            <Btn variant="ghost">⬇️ ZIP එකක් විදියට</Btn>
          </a>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <Card className="!p-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="🔍 file search…"
            className="mb-3 w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-400/60"
          />
          <div className="scroll-thin max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            {grouped.map(([folder, list]) => (
              <div key={folder}>
                <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">{folder}/</p>
                <ul className="space-y-1">
                  {list.map((f) => (
                    <li key={f.path}>
                      <button
                        onClick={() => setSelected(f.path)}
                        className={`w-full truncate rounded-lg px-2.5 py-2 text-left font-mono text-[12px] transition ${
                          selected === f.path
                            ? "bg-gradient-to-r from-violet-600/40 to-cyan-500/20 text-white"
                            : "text-slate-300 hover:bg-white/5"
                        }`}
                      >
                        {f.path.split("/").pop()}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {loading && <p className="text-sm text-slate-500">Loading code…</p>}
            {!loading && filtered.length === 0 && <p className="text-sm text-slate-500">File එකක් හම්බුන් නෑ.</p>}
          </div>
        </Card>

        <Card className="!p-0 overflow-hidden">
          {current ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/40 px-4 py-3">
                <p className="font-mono text-sm text-cyan-300">{current.path}</p>
                <div className="flex items-center gap-2">
                  <Pill tone="slate">{(current.size / 1024).toFixed(1)} KB</Pill>
                  <CopyBtn text={current.content} label="Copy file" />
                </div>
              </div>
              <pre className="scroll-thin max-h-[72vh] overflow-auto bg-[#0a0a14] p-4 font-mono text-[12px] leading-relaxed text-slate-200">
                {current.content}
              </pre>
            </>
          ) : (
            <p className="p-8 text-sm text-slate-500">File එකක් select කරන්න 👈</p>
          )}
        </Card>
      </div>
    </div>
  );
}
