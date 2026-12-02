import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { schema } from "./schema";

// One small query function over Postgres. In production it talks to the hosted
// database named in DATABASE_URL. With no DATABASE_URL (local development) it uses
// an embedded Postgres kept in the .data folder, so the panel can be tried offline.

type Runner = {
  query: (text: string, params: unknown[]) => Promise<Record<string, unknown>[]>;
  exec: (text: string) => Promise<void>;
};

const globalForDb = globalThis as typeof globalThis & { __lbDb?: Promise<Runner> };

async function connect(): Promise<Runner> {
  const url = process.env.DATABASE_URL;
  let runner: Runner;
  if (url) {
    const { default: postgres } = await import("postgres");
    // prepare:false keeps this compatible with pooled connections (Supabase, Neon).
    const sql = postgres(url, { prepare: false, max: 3, idle_timeout: 20, onnotice: () => {} });
    runner = {
      query: async (text, params) => (await sql.unsafe(text, params as never[])) as unknown as Record<string, unknown>[],
      exec: async (text) => {
        await sql.unsafe(text);
      },
    };
  } else {
    if (process.env.VERCEL) throw new Error("DATABASE_URL is not set.");
    const { PGlite } = await import("@electric-sql/pglite");
    await mkdir(path.join(/*turbopackIgnore: true*/ process.cwd(), ".data"), { recursive: true });
    const db = new PGlite(path.join(/*turbopackIgnore: true*/ process.cwd(), ".data", "pg"));
    runner = {
      query: async (text, params) => (await db.query(text, params)).rows as Record<string, unknown>[],
      exec: async (text) => {
        await db.exec(text);
      },
    };
  }
  await runner.exec(schema);
  await seedLocalRates(runner);
  return runner;
}

// Prices are kept out of the repository. On a developer machine they can be loaded
// from private/rates.json (ignored by git) the first time the database is empty.
async function seedLocalRates(runner: Runner) {
  if (process.env.VERCEL) return;
  const have = await runner.query("select 1 from rates limit 1", []);
  if (have.length > 0) return;
  try {
    const raw = await readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), "private", "rates.json"), "utf8");
    const data = JSON.parse(raw) as { rates?: Record<string, Record<string, number>>; settings?: Record<string, unknown> };
    for (const [band, row] of Object.entries(data.rates ?? {})) {
      for (const [pkg, amount] of Object.entries(row)) {
        await runner.query("insert into rates (size_band, package, amount) values ($1, $2, $3) on conflict do nothing", [band, pkg, amount]);
      }
    }
    for (const [key, value] of Object.entries(data.settings ?? {})) {
      await runner.query("insert into settings (key, value) values ($1, $2::jsonb) on conflict do nothing", [key, JSON.stringify(value)]);
    }
  } catch {
    // No private file: rates are entered in the panel's settings instead.
  }
}

function runner() {
  globalForDb.__lbDb ??= connect().catch((err) => {
    globalForDb.__lbDb = undefined;
    throw err;
  });
  return globalForDb.__lbDb;
}

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await (await runner()).query(text, params)) as T[];
}

export async function one<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | undefined> {
  return (await q<T>(text, params))[0];
}
