import { ensureSeed } from "@/lib/store";
import { migrate } from "@/lib/migrate";

const globalForReady = globalThis as typeof globalThis & {
  __shadowReady?: Promise<void>;
};

/** Runs auto-migration + idempotent seed once per process. */
export function ensureReady(): Promise<void> {
  if (!globalForReady.__shadowReady) {
    globalForReady.__shadowReady = (async () => {
      try {
        await migrate();
      } catch (e) {
        console.error("[shadow-x] migration failed:", e);
      }
      try {
        await ensureSeed();
      } catch (e) {
        console.error("[shadow-x] seed failed:", e);
      }
    })();
  }
  return globalForReady.__shadowReady;
}
