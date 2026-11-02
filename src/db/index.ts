import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// Errors that mean the connection never opened, so the query never reached Neon and is safe to resend.
const CONNECT_FAILURES = new Set(["ETIMEDOUT", "ENETUNREACH", "ECONNREFUSED", "EAI_AGAIN", "UND_ERR_CONNECT_TIMEOUT"]);

function neverConnected(err: unknown): boolean {
  for (let e = err as { code?: string; cause?: unknown } | undefined, depth = 0; e && depth < 6; e = e.cause as typeof e, depth++) {
    if (e.code && CONNECT_FAILURES.has(e.code)) return true;
  }
  return false;
}

// A flaky network to Neon (timeouts on the first request after a pause) otherwise surfaces as a 500, e.g. on sign-in.
// Only connect-phase failures are retried, so a write can never run twice.
neonConfig.fetchFunction = async (input: RequestInfo | URL, init?: RequestInit) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(input, init);
    } catch (err) {
      if (attempt >= 3 || !neverConnected(err)) throw err;
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
};

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  return drizzle({ client: neon(url), schema });
}

let instance: ReturnType<typeof create> | undefined;

/** Lazy so the app (and `next build`) can run without a database configured. */
export function getDb() {
  return (instance ??= create());
}

export const hasDb = () => Boolean(process.env.DATABASE_URL);
export { schema };
