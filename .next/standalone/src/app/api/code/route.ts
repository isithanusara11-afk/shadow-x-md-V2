import { promises as fs } from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ROOT_FILES = [
  "package.json",
  "next.config.ts",
  "tsconfig.json",
  "drizzle.config.ts",
  "postcss.config.mjs",
  "eslint.config.mjs",
  ".env.example",
];

async function walk(dir: string, base: string, out: string[]): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "node_modules" || e.name === ".next") continue;
      await walk(full, base, out);
    } else if (e.isFile() && /\.(ts|tsx|css|json|mjs)$/.test(e.name)) {
      out.push(path.relative(base, full));
    }
  }
}

export async function GET() {
  const root = process.cwd();
  const files: string[] = [];
  await walk(path.join(root, "src"), root, files);
  for (const f of ROOT_FILES) {
    if (!files.includes(f)) files.push(f);
  }
  files.sort();

  const result: { path: string; content: string; size: number }[] = [];
  for (const f of files) {
    try {
      const content = await fs.readFile(path.join(root, f), "utf8");
      result.push({ path: f, content, size: content.length });
    } catch {
      /* skip unreadable files */
    }
  }

  return Response.json({ ok: true, files: result });
}
