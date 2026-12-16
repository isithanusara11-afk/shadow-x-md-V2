import { ensureSeed } from "@/lib/store";

const globalForReady = globalThis as typeof globalThis & {
  __shadowReady?: Promise<void>;
};

/** Runs the idempotent seed (session row + settings + sample commands) once per process. */
export function ensureReady(): Promise<void> {
  if (!globalForReady.__shadowReady) {
    globalForReady.__shadowReady = ensureSeed().catch(() => undefined);
  }
  return globalForReady.__shadowReady;
}
