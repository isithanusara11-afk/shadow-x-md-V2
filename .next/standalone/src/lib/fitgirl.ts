import * as cheerio from "cheerio";

const BASE = "https://fitgirl-repacks.site";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

export const FILE_HOST_LABELS: Record<string, string> = {
  "datanodes.to": "DataNodes",
  "fuckingfast.co": "FuckingFast",
  "filekeeper.net": "FileKeeper",
  "1fichier.com": "1Fichier",
  "gofile.io": "GoFile",
  "pixeldrain.com": "PixelDrain",
  "bowfile.com": "BowFile",
  "ddownload.com": "DDownload",
  "rapidgator.net": "RapidGator",
  "clicknupload.click": "ClicknUpload",
  "hitfile.net": "HitFile",
  "filerio.com": "FileRio",
  "magnet:?": "Torrent Magnet",
};

export type FitGirlResult = {
  title: string;
  url: string;
  image?: string;
  excerpt?: string;
};

export type FitGirlHost = {
  key: string;
  label: string;
  links: string[];
};

export type FitGirlGame = {
  title: string;
  url: string;
  image?: string;
  originalSize?: string;
  repackSize?: string;
  magnet?: string;
  hosts: FitGirlHost[];
  totalParts: number;
};

async function fetchHtml(url: string, timeout = 20000): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "user-agent": UA,
      accept: "text/html,application/xhtml+xml",
      "accept-language": "en-US,en;q=0.9",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`fitgirl responded HTTP ${res.status}`);
  return await res.text();
}

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function normalizeUrl(href: string): string {
  try {
    const u = new URL(href, BASE);
    u.search = "";
    u.hash = "";
    return u.toString();
  } catch {
    return href;
  }
}

export function shortTitle(title: string, max = 70): string {
  const t = clean(title);
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

export async function searchRepacks(query: string, limit = 6): Promise<FitGirlResult[]> {
  const html = await fetchHtml(`${BASE}/?s=${encodeURIComponent(query)}`);
  const $ = cheerio.load(html);
  const out: FitGirlResult[] = [];
  const seen = new Set<string>();

  $("article.post, div.post").each((_, el) => {
    if (out.length >= limit) return;
    const node = $(el);
    const a = node.find(".entry-title a").first();
    const href = a.attr("href");
    const title = clean(a.text());
    if (!href || !title) return;
    const url = normalizeUrl(href);
    if (!url.startsWith(`${BASE}/`) || seen.has(url)) return;
    if (/updates-digest|comment|category/i.test(url)) return;
    seen.add(url);
    const img = node.find("img").first().attr("src") || undefined;
    const excerpt = clean(node.find(".entry-content").text()).slice(0, 220);
    out.push({
      title: shortTitle(title),
      url,
      image: img && /^https?:/.test(img) ? img : undefined,
      excerpt,
    });
  });

  return out;
}

export async function popularRepacks(limit = 6): Promise<FitGirlResult[]> {
  const html = await fetchHtml(`${BASE}/popular-repacks/`);
  const $ = cheerio.load(html);
  const out: FitGirlResult[] = [];
  const seen = new Set<string>();
  $("a[href]").each((_, el) => {
    if (out.length >= limit) return;
    const href = $(el).attr("href");
    const title = clean($(el).text());
    if (!href || title.length < 8) return;
    const url = normalizeUrl(href);
    if (!/^https:\/\/fitgirl-repacks\.site\/[a-z0-9-]+\/$/.test(url)) return;
    if (seen.has(url) || /updates-digest|category|popular|tag/i.test(url)) return;
    seen.add(url);
    out.push({ title: shortTitle(title), url });
  });
  return out;
}

function hostKeyFromUrl(href: string): string | null {
  try {
    const u = new URL(href);
    const host = u.hostname.replace(/^www\./, "");
    if (host in FILE_HOST_LABELS) return host;
    if (href.startsWith("magnet:")) return "magnet:?";
    return null;
  } catch {
    return null;
  }
}

export async function getGame(pageUrl: string): Promise<FitGirlGame> {
  const html = await fetchHtml(pageUrl, 25000);
  const $ = cheerio.load(html);

  const title = clean($("h1.entry-title").first().text() || $("title").first().text());
  const rawText = $.text();

  const originalSize = rawText.match(/Original Size:\s*([0-9.]+\s*[KMG]B)/i)?.[1];
  const repackSize = rawText.match(/Repack Size:\s*([^\n]{3,70})/)?.[1]?.split(/[.!?]\s/)[0];
  const magnet = html.match(/magnet:\?xt=urn:btih:[A-Za-z0-9]{32,40}[^"'\s<>]*/)?.[0];

  const image = $("div.entry-content img").first().attr("src") || undefined;

  const groups = new Map<string, Set<string>>();
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    const key = hostKeyFromUrl(href);
    if (!key) return;
    if (key === "magnet:?") return;
    const isPart = /part\d+\.(rar|7z|exe)|\.part\d+/i.test(href) || /\/download\//i.test(href);
    if (!isPart) return;
    if (!groups.has(key)) groups.set(key, new Set());
    groups.get(key)!.add(href);
  });

  const hosts: FitGirlHost[] = [...groups.entries()]
    .map(([key, links]) => ({
      key,
      label: FILE_HOST_LABELS[key] ?? key,
      links: [...links].sort((a, b) => {
        const score = (v: string) => (/(optional|bonus|update|patch|language|dlc)/i.test(v) ? 1 : 0);
        const pa = Number(a.match(/part(\d+)/i)?.[1] ?? 0);
        const pb = Number(b.match(/part(\d+)/i)?.[1] ?? 0);
        return score(a) - score(b) || pa - pb || a.localeCompare(b);
      }),
    }))
    .sort((a, b) => b.links.length - a.links.length);

  const magnetHost: FitGirlHost | null =
    magnet && /magnet/.test(html) ? { key: "magnet:?", label: "Torrent Magnet", links: [magnet] } : null;

  return {
    title: shortTitle(title, 120),
    url: pageUrl,
    image: image && /^https?:/.test(image) ? image : undefined,
    originalSize,
    repackSize: repackSize ? clean(repackSize) : undefined,
    magnet,
    hosts: magnetHost && hosts.length === 0 ? [magnetHost] : hosts,
    totalParts: hosts.reduce((acc, h) => acc + h.links.length, 0),
  };
}

/** aria2c / wget batch script for a download job. */
export function buildDownloadScript(
  title: string,
  host: string,
  parts: string[],
  magnet?: string,
): string {
  const lines: string[] = [];
  lines.push(":: ===============================================");
  lines.push(`::  SHADOW X MD  -  FitGirl Repack Downloader`);
  lines.push(`::  Game : ${title}`);
  lines.push(`::  Host : ${host}`);
  lines.push(`::  Parts: ${parts.length}`);
  lines.push("::  Run this file after installing aria2 (or use wget).");
  lines.push(":: ===============================================");
  lines.push("");
  lines.push("@echo off");
  lines.push("title Shadow X MD - %~n0");
  lines.push(`mkdir "%~dp0${title.slice(0, 40).replace(/[^\w -]/g, "")}" 2>nul`);
  lines.push("");
  parts.forEach((p, i) => {
    lines.push(`echo [${i + 1}/${parts.length}] downloading part ${i + 1}...`);
    lines.push(`aria2c -x8 -s8 -k1M -c --dir="%~dp0" "${p}" || curl -L -o "%~dp0part-${i + 1}.rar" "${p}"`);
    lines.push("if errorlevel 1 goto :retry");
    lines.push("goto :next");
    lines.push(":retry");
    lines.push("echo Retry needed - link may have expired.");
    lines.push("pause");
    lines.push(":next");
    lines.push("");
  });
  lines.push("echo.");
  lines.push("echo All parts downloaded. Extract part001.rar with WinRAR / 7-Zip.");
  if (magnet) lines.push(`rem Torrent mirror: ${magnet}`);
  lines.push("pause");
  return lines.join("\r\n");
}
