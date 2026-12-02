import { randomBytes } from "node:crypto";
import { one, q } from "./db";
import type { Decision } from "./decide";
import type { Lead } from "./leads";
import { propertyLine } from "./wording";

export type Quote = {
  id: number;
  lead_id: number;
  created_at: Date;
  number: string;
  token: string;
  package: string;
  size_band: string;
  amount: number;
  upsell_package: string;
  upsell_amount: number;
  valid_until: string;
  snapshot: { name: string; company: string; property: string; location: string; shootDate: string | null; vacant: boolean; hostingRenewal: number; date: string };
  sent_at: Date | null;
};

const COLS = "id, lead_id, created_at, number, token, package, size_band, amount, upsell_package, upsell_amount, valid_until::text as valid_until, snapshot, sent_at";

function tidy(row: Record<string, unknown>): Quote {
  const snapshot = typeof row.snapshot === "string" ? JSON.parse(row.snapshot) : row.snapshot;
  return { ...(row as unknown as Quote), snapshot };
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

// A quote freezes the price and details it was sent with, so later price changes never rewrite it.
export async function createQuote(lead: Lead, d: Extract<Decision, { action: "quote" }>, hostingRenewal: number, vacant: boolean) {
  const year = new Date().getFullYear();
  const count = await one<{ n: number }>("select count(*)::int as n from quotes where number like $1", [`LB-${year}-%`]);
  const number = `LB-${year}-${String((count?.n ?? 0) + 1).padStart(3, "0")}`;
  const snapshot: Quote["snapshot"] = {
    name: lead.name,
    company: lead.company,
    property: propertyLine({ ...lead, location: "" }),
    location: lead.location,
    shootDate: lead.shoot_date,
    vacant,
    hostingRenewal,
    date: iso(new Date()),
  };
  const row = await one(
    `insert into quotes (lead_id, number, token, package, size_band, amount, upsell_package, upsell_amount, valid_until, snapshot)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb) returning ${COLS}`,
    [lead.id, number, randomBytes(16).toString("hex"), d.package, lead.size_band, d.amount, d.upsell?.package ?? "", d.upsell?.amount ?? 0, iso(new Date(Date.now() + 14 * 86400000)), JSON.stringify(snapshot)],
  );
  return tidy(row!);
}

export async function quoteByToken(token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) return undefined;
  const row = await one(`select ${COLS} from quotes where token = $1`, [token]);
  return row ? tidy(row) : undefined;
}

export async function leadQuotes(leadId: number) {
  return (await q(`select ${COLS} from quotes where lead_id = $1 order by id desc`, [leadId])).map(tidy);
}

export async function markQuoteSent(id: number) {
  await q("update quotes set sent_at = now() where id = $1", [id]);
}
