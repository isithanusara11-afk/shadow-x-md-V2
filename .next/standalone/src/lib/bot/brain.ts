import { db } from "@/db";
import { botCommands, botFriends } from "@/db/schema";
import type { BotButton } from "@/db/schema";
import { and, eq, ilike } from "drizzle-orm";
import {
  getGame,
  popularRepacks,
  searchRepacks,
  shortTitle,
  type FitGirlGame,
  type FitGirlResult,
} from "@/lib/fitgirl";
import { bumpCommandUsage, getSettings } from "@/lib/store";

export type BrainReply = {
  text: string;
  buttons?: BotButton[];
  imageUrl?: string;
  command?: string;
};

type FitState = {
  results?: FitGirlResult[];
  game?: FitGirlGame;
  host?: string;
  offset?: number;
  ts: number;
};

const globalForBrain = globalThis as typeof globalThis & {
  __shadowFitState?: Map<string, FitState>;
};

const fitState: Map<string, FitState> =
  globalForBrain.__shadowFitState ?? (globalForBrain.__shadowFitState = new Map());

const TTL = 1000 * 60 * 20;

function stateFor(chatKey: string): FitState {
  const existing = fitState.get(chatKey);
  if (existing && Date.now() - existing.ts < TTL) return existing;
  const fresh: FitState = { ts: Date.now() };
  fitState.set(chatKey, fresh);
  return fresh;
}

function btn(id: string, text: string): BotButton {
  return { id, text };
}

function colomboTime(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    dateStyle: "full",
    timeStyle: "long",
  }).format(new Date());
}

const JOKES = [
  "🤣 Lag wela game download karanna gihin HDD eka marapu type eka — Shadow X MD දන්නවා 😎",
  "😂 Friend: bot eka AI da? You: ai nathnam mata me panel eka hadanna beri wenna ida 😅",
  "🤖 Repack eka 47GB, internet eka 1Mbps... ඔයාගේ life story එක 💀",
];

/* ------------------------------------------------------------------ */
/* optional AI providers (only used if a key exists in the environment) */
/* ------------------------------------------------------------------ */

type Provider = { name: string; key: string; url: string; model: string; kind: "openai" | "gemini" | "anthropic" };

function pickProvider(): Provider | null {
  const env = process.env;
  const candidates: Provider[] = [
    { name: "openai", key: env.OPENAI_API_KEY ?? "", url: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini", kind: "openai" },
    { name: "groq", key: env.GROQ_API_KEY ?? "", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile", kind: "openai" },
    { name: "openrouter", key: env.OPENROUTER_API_KEY ?? "", url: "https://openrouter.ai/api/v1/chat/completions", model: "meta-llama/llama-3.3-70b-instruct", kind: "openai" },
    { name: "gemini", key: env.GEMINI_API_KEY ?? env.GOOGLE_API_KEY ?? "", url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent", model: "gemini-2.0-flash", kind: "gemini" },
    { name: "anthropic", key: env.ANTHROPIC_API_KEY ?? "", url: "https://api.anthropic.com/v1/messages", model: "claude-3-5-haiku-latest", kind: "anthropic" },
  ];
  return candidates.find((c) => c.key.length > 10) ?? null;
}

export function aiAvailable(): boolean {
  return pickProvider() !== null;
}

const SYSTEM_PROMPT = `You are "Shadow X MD", a friendly WhatsApp bot built by the Shadow owner.
You chat in casual Sinhala (Sri Lankan singlish) mixed with English, use light emojis, and keep answers short (max 6 lines).
You also help people download FitGirl repacks and explain how multi-part rar downloads work.`;

async function callAI(prompt: string): Promise<string | null> {
  const provider = pickProvider();
  if (!provider) return null;
  try {
    if (provider.kind === "openai") {
      const res = await fetch(provider.url, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${provider.key}` },
        body: JSON.stringify({
          model: provider.model,
          max_tokens: 400,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      return json.choices?.[0]?.message?.content?.trim() ?? null;
    }
    if (provider.kind === "gemini") {
      const res = await fetch(`${provider.url}?key=${provider.key}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
    }
    const res = await fetch(provider.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": provider.key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: provider.model,
        max_tokens: 400,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { content?: { text?: string }[] };
    return json.content?.[0]?.text?.trim() ?? null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* FitGirl helpers                                                     */
/* ------------------------------------------------------------------ */

function gameCard(game: FitGirlGame, offset = 0): BrainReply {
  const host = game.hosts[0];
  if (!host) {
    return {
      text: `🎮 *${game.title}*\n\n⚠️ Direct links හම්බුන් නෑ. Torrent mirror eka ganna nabaru:\n${game.magnet ?? "-"}`,
      buttons: [btn("fitgirl_menu", "🎮 FitGirl Menu")],
      imageUrl: game.image,
      command: "fitgirl",
    };
  }
  const slice = host.links.slice(offset, offset + 12);
  const listText = slice
    .map((l, i) => `*${offset + i + 1}.* ${l}`)
    .join("\n");
  const hasMore = host.links.length > offset + 12;
  const buttons: BotButton[] = [];
  if (hasMore) buttons.push(btn(`fgmore:${offset + 12}`, "⏭️ ඊළඟ 12"));
  if (game.magnet) buttons.push(btn("fgmagnet", "🧲 Torrent"));
  if (game.hosts.length > 1) buttons.push(btn("fghosts", "🔁 අනිත් host"));
  buttons.push(btn("fitgirl_menu", "🎮 FitGirl"));
  return {
    text:
      `🎮 *${game.title}*\n\n` +
      `📦 Repack: ${game.repackSize ?? "?"}\n💿 Original: ${game.originalSize ?? "?"}\n` +
      `🔗 Host: *${host.label}* (${host.links.length} parts)\n` +
      `📄 මේ පාරේ parts ${offset + 1}-${offset + slice.length} 👇\n\n` +
      `${listText}\n\n` +
      `⚠️ Part ඔක්කොම download කරලා *part001.rar* extract කරන්න (WinRAR/7-Zip).`,
    buttons,
    imageUrl: game.image,
    command: "fitgirl",
  };
}

async function fitGirlSearch(chatKey: string, query: string): Promise<BrainReply> {
  const state = stateFor(chatKey);
  const q = query.trim();
  if (!q) {
    return {
      text:
        "🎮 *FitGirl Repack Downloader*\n\nකොහොමද use කරන්නෙ:\n`.fitgirl elden ring`\n`.fg gta 5`\n\nඊට පස්සේ මම game එකේ ඔක්කොම parts ගෙනත් දෙනවා 📦",
      buttons: [btn("fgpopular", "🔥 Popular Games")],
      command: "fitgirl",
    };
  }
  const results = await searchRepacks(q, 6);
  if (results.length === 0) {
    return {
      text: `😕 *${q}* කියලා repack එකක් හම්බුන් නෑ.\nඅනිත් නමකින් try කරන්න (english වලින් type කරන්න).`,
      buttons: [btn("fgpopular", "🔥 Popular Games")],
      command: "fitgirl",
    };
  }
  state.results = results;
  state.ts = Date.now();
  const list = results.map((r, i) => `${i + 1}. ${shortTitle(r.title, 55)}`).join("\n");
  const buttons: BotButton[] = results
    .slice(0, 3)
    .map((r, i) => btn(`fgsel:${i}`, `📦 ${i + 1}`));
  buttons.push(btn("fgmore_sel", "🔢 අනිත් ඒවා"));
  return {
    text:
      `🔍 *"${q}"* — ${results.length} results හම්බුනා 🎯\n\n${list}\n\n` +
      `Button එකක් ඔබන්න, නැත්තම් \`.fg 1\` වගේ number එකක් දෙන්න.`,
    buttons,
    command: "fitgirl",
  };
}

async function selectResult(chatKey: string, index: number): Promise<BrainReply> {
  const state = stateFor(chatKey);
  const target = state.results?.[index];
  if (!target) {
    return { text: "❗ පරණ search එක expire වෙලා. ආයෙත් `.fg <game name>` දෙන්න." };
  }
  const game = await getGame(target.url);
  state.game = game;
  state.host = game.hosts[0]?.key;
  state.offset = 0;
  state.ts = Date.now();
  return gameCard(game, 0);
}

function nextParts(chatKey: string, offset: number): BrainReply {
  const state = stateFor(chatKey);
  if (!state.game) return { text: "❗ මුලින්ම `.fg <game name>` දීලා game එක select කරන්න." };
  state.offset = offset;
  state.ts = Date.now();
  return gameCard(state.game, offset);
}

function magnetReply(chatKey: string): BrainReply {
  const state = stateFor(chatKey);
  const magnet = state.game?.magnet;
  if (!magnet) return { text: "🧲 magnet link එකක් මේ game එකට නෑ." };
  return {
    text: `🧲 *Torrent Magnet*\n\n${magnet.slice(0, 900)}\n\nqBittorrent / utorrent එකට paste කරන්න.`,
    buttons: [btn("fgparts0", "📦 Direct Parts")],
    command: "fitgirl",
  };
}

function hostListReply(chatKey: string): BrainReply {
  const state = stateFor(chatKey);
  const game = state.game;
  if (!game) return { text: "❗ මුලින්ම game එකක් select කරන්න `.fg <name>`." };
  const list = game.hosts.map((h, i) => `${i + 1}. *${h.label}* — ${h.links.length} parts`).join("\n");
  return {
    text: `🔁 *Mirror hosts* — ${game.title}\n\n${list}\n\nNumber එක දෙන්න නතර් button එකක් ඔබන්න.`,
    buttons: game.hosts.slice(0, 3).map((h, i) => btn(`fghost:${h.key}`, `🔗 ${i + 1}`)),
    command: "fitgirl",
  };
}

function switchHost(chatKey: string, key: string): BrainReply {
  const state = stateFor(chatKey);
  const game = state.game;
  if (!game) return { text: "❗ game එකක් select කරලා නෑ." };
  const host = game.hosts.find((h) => h.key === key) ?? game.hosts[0];
  state.host = host.key;
  state.offset = 0;
  state.ts = Date.now();
  return gameCard(game, 0);
}

/* ------------------------------------------------------------------ */
/* main entry                                                          */
/* ------------------------------------------------------------------ */

function mainMenu(settings: Record<string, string>): BrainReply {
  return {
    text:
      `🖤 *${settings.botName ?? "Shadow X MD"}* — MENU\n\n` +
      `🎮 *FitGirl*\n  • .fg <game name> — game search\n  • .fgpop — popular repacks\n\n` +
      `🤖 *Bot*\n  • .ping — bot alive\n  • .owner — owner info\n  • .time — Sri Lanka time\n  • .ai <message> — AI chat\n  • .id — chat id\n\n` +
      `⚙️ *Panel*\n  • /pair — number pair\n  • /commands — button commands\n  • /fitgirl — download panel\n\n_${settings.footer ?? ""}_`,
    buttons: [
      btn("fitgirl_menu", "🎮 FitGirl"),
      btn("fgpopular", "🔥 Popular"),
      btn("owner", "👑 Owner"),
    ],
    command: "menu",
  };
}

async function popularReply(): Promise<BrainReply> {
  const results = await popularRepacks(6);
  if (results.length === 0) {
    return { text: "🔥 Popular list එක දැන් ගන්න බෑ. පස්සේ try කරන්න." };
  }
  const list = results.map((r, i) => `${i + 1}. ${shortTitle(r.title, 55)}`).join("\n");
  return {
    text: `🔥 *Popular FitGirl Repacks*\n\n${list}\n\n\`.fg <name>\` දීලා ඕන එකක් ගන්න.`,
    buttons: [btn("fitgirl_menu", "🎮 FitGirl"), btn("ping", "📡 Ping")],
    command: "fitgirl",
  };
}

async function findCustomCommand(clean: string) {
  const rows = await db
    .select()
    .from(botCommands)
    .where(and(eq(botCommands.enabled, true), ilike(botCommands.pattern, clean)))
    .limit(1);
  return rows[0] ?? null;
}

export async function handleIncoming(input: {
  text: string;
  chatKey?: string;
  senderName?: string;
  senderJid?: string;
  source?: "web" | "wa";
}): Promise<BrainReply> {
  const chatKey = input.chatKey ?? "web";
  const senderName = input.senderName?.split(" ")[0] || "යාළුවා";
  const settings = await getSettings();
  const prefix = settings.prefix || ".";
  const raw = (input.text ?? "").trim();
  const state = stateFor(chatKey);

  if (!raw) return { text: "🤔 message එකක් එවන්න!" };

  // greetings (no prefix)
  if (/^(hi|hello|hey|ayubowan|ආයුබෝවන්|kohomada|kohomada|machan)$/i.test(raw)) {
    const welcome = (settings.welcomeText ?? "").replaceAll("{name}", senderName);
    return {
      text: welcome || `👋 ආයුබෝවන් ${senderName}!`,
      buttons: [btn("menu", "📜 Menu"), btn("fitgirl_menu", "🎮 FitGirl")],
      command: "welcome",
    };
  }

  // button payloads: "menu", "fgsel:0", "fgmore:12", "owner" ...
  const btnMatch = raw.match(/^([a-z_]+[a-z0-9_]*)(?::(-?\d+))?$/i);

  const strip = raw.startsWith(prefix) ? raw.slice(prefix.length) : raw;
  const [head, ...rest] = strip.split(/\s+/);
  const cmd = head.toLowerCase();
  const arg = rest.join(" ");

  const isButtonLike = !raw.startsWith(prefix) && btnMatch;
  if (isButtonLike) {
    const id = btnMatch![1].toLowerCase();
    const num = btnMatch![2] !== undefined ? Number(btnMatch![2]) : undefined;
    if (id === "menu") return mainMenu(settings);
    if (id === "owner")
      return {
        text: `👑 *${settings.ownerName}*\n🤖 Bot: ${settings.botName}\n⚡ Mode: Button MD\n💬 Panel: /chat`,
        buttons: [btn("menu", "📜 Menu")],
        command: "owner",
      };
    if (id === "ping")
      return { text: "pong 🏓 මම දැන් ලයිව් 😎", buttons: [btn("menu", "📜 Menu")], command: "ping" };
    if (id === "fitgirl_menu")
      return { text: "🎮 *FitGirl Repack Downloader*\n\nGame name එකක් type කරන්න:\n`.fg elden ring`", buttons: [btn("fgpopular", "🔥 Popular")], command: "fitgirl" };
    if (id === "fgpopular") return await popularReply();
    if (id === "fgmore_sel") {
      const list = (state.results ?? []).map((r, i) => `${i + 1}. ${shortTitle(r.title, 55)}`).join("\n");
      return { text: `🔢 Number එක type කරන්න:\n\n${list}`, command: "fitgirl" };
    }
    if (id === "fgsel" && num !== undefined) return await selectResult(chatKey, num - 1);
    if (id === "fgparts0") return state.game ? gameCard(state.game, 0) : { text: "❗ game එකක් නෑ." };
    if (id === "fgmore" && num !== undefined) return nextParts(chatKey, num);
    if (id === "fgmagnet") return magnetReply(chatKey);
    if (id === "fghosts") return hostListReply(chatKey);
    if (id.startsWith("fghost") && id.includes(":")) return switchHost(chatKey, id.split(":")[1]);
  }

  // numeric selection -> pick search result
  if (!raw.startsWith(prefix) && /^\d+$/.test(strip) && state.results?.length) {
    return await selectResult(chatKey, Number(strip) - 1);
  }

  switch (cmd) {
    case "menu":
    case "help":
    case "allmenu":
      return mainMenu(settings);
    case "ping":
      return { text: "pong 🏓 Shadow X MD alive! ⚡", command: "ping" };
    case "owner":
      return {
        text: `👑 *${settings.ownerName}*\n🤖 Bot: ${settings.botName}\n⚡ Mode: Button MD`,
        buttons: [btn("menu", "📜 Menu")],
        command: "owner",
      };
    case "time":
      return { text: `🕐 *Sri Lanka*\n${colomboTime()}`, command: "time" };
    case "id":
      return { text: `🆔 chat: \`${chatKey}\`\nsource: ${input.source ?? "web"}`, command: "id" };
    case "joke":
      return { text: JOKES[Math.floor(Math.random() * JOKES.length)], command: "joke" };
    case "fgpop":
    case "fgpopular":
      return await popularReply();
    case "fg":
    case "fitgirl":
    case "game":
      return await fitGirlSearch(chatKey, arg);
    case "fgsel": {
      const n = Number(arg);
      if (!Number.isFinite(n)) return { text: "❗ number එකක් දෙන්න: `.fgsel 1`" };
      return await selectResult(chatKey, n - 1);
    }
    case "fgmore": {
      const n = Number(arg);
      return nextParts(chatKey, Number.isFinite(n) ? n : (state.offset ?? 0) + 12);
    }
    case "fgmagnet":
      return magnetReply(chatKey);
    case "fghosts":
      return hostListReply(chatKey);
    case "fghost":
      return switchHost(chatKey, arg.trim());
    case "friends": {
      const rows = await db.select().from(botFriends).limit(25);
      if (rows.length === 0)
        return { text: "👥 Friend list eka හිස්. Panel eken add කරන්න (/friends)." };
      return {
        text: `👥 *Friends (${rows.length})*\n\n${rows.map((f) => `• ${f.name} — ${f.phone}`).join("\n")}`,
        command: "friends",
      };
    }
    case "addfriend": {
      const phone = arg.match(/\+?\d{9,15}/)?.[0];
      if (!phone) return { text: "❗ විදිය: `.addfriend 94771234567 Kasun`" };
      const name = arg.replace(phone, "").trim() || "Friend";
      await db
        .insert(botFriends)
        .values({ name, phone: phone.replace(/\D/g, "") })
        .onConflictDoNothing();
      return { text: `✅ *${name}* (${phone}) friend list එකට add වුනා 🤝`, command: "addfriend" };
    }
    case "ai":
    case "gpt": {
      if (!arg) return { text: "🧠 මොකක්ද අහන්න ඕන? `.ai <question>`" };
      const ai = settings.aiEnabled !== "false" ? await callAI(arg) : null;
      return {
        text:
          ai ??
          `🧠 *${senderName}*, මට AI key එකක් නෑ panel eke, ඒත් මම මෙහෙම උදව් කරන්නම්:\n\n• \`.fg <game>\` — FitGirl parts\n• \`.menu\` — full menu\n\n(Set OPENAI_API_KEY or GEMINI_API_KEY env var to enable real AI)`,
        command: "ai",
      };
    }
    default:
      break;
  }

  // custom commands from the panel
  const custom = await findCustomCommand(cmd);
  if (custom) {
    await bumpCommandUsage(custom.pattern);
    return {
      text: custom.replyText + (custom.footer ? `\n\n_${custom.footer}_` : ""),
      buttons: (custom.buttons as BotButton[]) ?? [],
      command: custom.pattern,
    };
  }

  // AI fallback
  if (settings.aiEnabled !== "false") {
    const ai = await callAI(raw);
    if (ai) return { text: ai, command: "ai" };
  }

  return {
    text:
      `🤖 මට ඒ command එක තේරුන් නෑ 😅\n\n`.trim() +
      `මේවා try කරන්න:\n• \`.menu\`\n• \`.fg <game name>\`\n• \`.ai <message>\``,
    buttons: [btn("menu", "📜 Menu"), btn("fitgirl_menu", "🎮 FitGirl")],
  };
}
