import { randomBytes } from "node:crypto";
import type { SizeBand } from "@/lib/content";
import { one, q } from "./db";

export const STATUSES = [
  { id: "new", label: "New" },
  { id: "quoted", label: "Quoted" },
  { id: "accepted", label: "Accepted" },
  { id: "booked", label: "Booked" },
  { id: "delivered", label: "Delivered" },
  { id: "lost", label: "Lost" },
] as const;
export type Status = (typeof STATUSES)[number]["id"];

export type Lead = {
  id: number;
  ref: string;
  created_at: Date;
  updated_at: Date;
  status: Status;
  source: string;
  name: string;
  company: string;
  phone: string;
  property_type: string;
  size_band: SizeBand | "";
  size_text: string;
  location: string;
  wants: string[];
  shoot_date: string | null;
  notes: string;
  package: string;
  needs_you: boolean;
  needs_reason: string;
  last_inbound_at: Date | null;
  last_outbound_at: Date | null;
  next_follow_up_at: Date | null;
  follow_ups: number;
  booked_for: string | null;
  calendar_event_id: string;
  lost_reason: string;
};

export type Message = { id: number; lead_id: number; created_at: Date; direction: "in" | "out"; kind: string; body: string; link: string; wa_id: string | null; status: string };
export type LeadEvent = { id: number; lead_id: number; created_at: Date; text: string };

const LEAD_COLS = `id, ref, created_at, updated_at, status, source, name, company, phone, property_type, size_band, size_text, location, wants,
  shoot_date::text as shoot_date, notes, package, needs_you, needs_reason, last_inbound_at, last_outbound_at, next_follow_up_at, follow_ups,
  booked_for::text as booked_for, calendar_event_id, lost_reason`;

function tidy(row: Record<string, unknown>): Lead {
  const wants = typeof row.wants === "string" ? (JSON.parse(row.wants) as string[]) : ((row.wants as string[]) ?? []);
  return { ...(row as unknown as Lead), wants };
}

// Kenyan numbers arrive as 0712…, 712…, +254712… or 254712…. Store digits with the country code.
export function normPhone(raw: string) {
  let d = (raw || "").replace(/\D/g, "");
  if (d.startsWith("0") && d.length === 10) d = `254${d.slice(1)}`;
  else if (d.length === 9 && (d.startsWith("7") || d.startsWith("1"))) d = `254${d}`;
  return d;
}

// Short code a visitor's WhatsApp message carries, so it can be matched to their form.
function newRef() {
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from(randomBytes(5), (b) => letters[b % letters.length]).join("");
}

export type LeadInput = Partial<Pick<Lead, "ref" | "source" | "name" | "company" | "phone" | "property_type" | "size_band" | "size_text" | "location" | "wants" | "shoot_date" | "notes">>;

export async function createLead(input: LeadInput): Promise<Lead> {
  // The form makes its own reference; keep it unless it is malformed or already used.
  const given = /^[A-HJ-NP-Z2-9]{5}$/.test(input.ref ?? "") && !(await one("select 1 from leads where ref = $1", [input.ref])) ? input.ref! : newRef();
  const row = await one(
    `insert into leads (ref, source, name, company, phone, property_type, size_band, size_text, location, wants, shoot_date, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12) returning ${LEAD_COLS}`,
    [
      given,
      input.source ?? "website",
      input.name ?? "",
      input.company ?? "",
      normPhone(input.phone ?? ""),
      input.property_type ?? "",
      input.size_band ?? "",
      input.size_text ?? "",
      input.location ?? "",
      JSON.stringify(input.wants ?? []),
      input.shoot_date || null,
      input.notes ?? "",
    ],
  );
  const lead = tidy(row!);
  await addEvent(lead.id, `Enquiry received (${lead.source}).`);
  return lead;
}

const EDITABLE = new Set([
  "status", "source", "name", "company", "phone", "property_type", "size_band", "size_text", "location", "shoot_date", "notes", "package",
  "needs_you", "needs_reason", "last_inbound_at", "last_outbound_at", "next_follow_up_at", "follow_ups", "booked_for", "calendar_event_id", "lost_reason",
]);

export async function updateLead(id: number, patch: Partial<Lead>) {
  const keys = Object.keys(patch).filter((k) => EDITABLE.has(k) || k === "wants");
  if (keys.length === 0) return;
  const sets = keys.map((k, i) => (k === "wants" ? `wants = $${i + 2}::jsonb` : `${k} = $${i + 2}`));
  const values = keys.map((k) => {
    const v = (patch as Record<string, unknown>)[k];
    if (k === "wants") return JSON.stringify(v ?? []);
    if (k === "phone") return normPhone(String(v ?? ""));
    if ((k === "shoot_date" || k === "booked_for") && !v) return null;
    return v;
  });
  await q(`update leads set ${sets.join(", ")}, updated_at = now() where id = $1`, [id, ...values]);
}

export async function getLead(id: number) {
  const row = await one(`select ${LEAD_COLS} from leads where id = $1`, [id]);
  return row ? tidy(row) : undefined;
}

export async function leadByRef(ref: string) {
  const row = await one(`select ${LEAD_COLS} from leads where ref = $1`, [ref.toUpperCase()]);
  return row ? tidy(row) : undefined;
}

// The open lead for a phone number: the most recent one that is not finished.
export async function openLeadByPhone(phone: string) {
  const row = await one(`select ${LEAD_COLS} from leads where phone = $1 and status not in ('delivered','lost') order by id desc limit 1`, [normPhone(phone)]);
  return row ? tidy(row) : undefined;
}

export async function listLeads() {
  return (await q(`select ${LEAD_COLS} from leads order by needs_you desc, updated_at desc limit 500`)).map(tidy);
}

export async function addEvent(leadId: number, text: string) {
  await q("insert into events (lead_id, text) values ($1, $2)", [leadId, text]);
}

export async function leadEvents(leadId: number) {
  return q<LeadEvent>("select * from events where lead_id = $1 order by id desc", [leadId]);
}

export async function leadMessages(leadId: number) {
  return q<Message>("select * from messages where lead_id = $1 order by id asc", [leadId]);
}

export async function addMessage(m: { leadId: number; direction: "in" | "out"; body: string; kind?: string; link?: string; waId?: string | null; status?: string }) {
  const rows = await q<{ id: number }>(
    `insert into messages (lead_id, direction, kind, body, link, wa_id, status) values ($1,$2,$3,$4,$5,$6,$7)
     on conflict (wa_id) do nothing returning id`,
    [m.leadId, m.direction, m.kind ?? "text", m.body, m.link ?? "", m.waId ?? null, m.status ?? "sent"],
  );
  if (rows.length === 0) return false; // WhatsApp delivered this message twice
  await q(`update leads set ${m.direction === "in" ? "last_inbound_at" : "last_outbound_at"} = now(), updated_at = now() where id = $1`, [m.leadId]);
  return true;
}

export async function flag(leadId: number, reason: string) {
  await updateLead(leadId, { needs_you: true, needs_reason: reason });
  await addEvent(leadId, `Needs you: ${reason}`);
}

// Settings are small values the owner can change in the panel.
export async function getSettings() {
  const rows = await q<{ key: string; value: unknown }>("select key, value from settings");
  const out: Record<string, unknown> = {};
  // Depending on the database driver a stored value comes back parsed or as its JSON text.
  for (const r of rows) out[r.key] = typeof r.value === "string" ? safeParse(r.value) : r.value;
  const num = (v: unknown, fallback: number) => (v !== null && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v)) ? Number(v) : fallback);
  return {
    autoSend: out.auto_send !== false && out.auto_send !== "false",
    paymentDetails: typeof out.payment_details === "string" || typeof out.payment_details === "number" ? String(out.payment_details) : "",
    hostingRenewal: num(out.hosting_renewal, 0),
    followUpDays: num(out.follow_up_days, 2),
    maxFollowUps: num(out.max_follow_ups, 2),
  };
}
export type Settings = Awaited<ReturnType<typeof getSettings>>;

function safeParse(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

export async function setSetting(key: string, value: unknown) {
  await q("insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do update set value = excluded.value", [key, JSON.stringify(value)]);
}

export type Rates = Record<string, Record<string, number>>;

export async function getRates(): Promise<Rates> {
  const rows = await q<{ size_band: string; package: string; amount: number }>("select size_band, package, amount from rates");
  const out: Rates = {};
  for (const r of rows) (out[r.size_band] ??= {})[r.package] = Number(r.amount);
  return out;
}

export async function setRate(band: string, pkg: string, amount: number) {
  if (!amount) await q("delete from rates where size_band = $1 and package = $2", [band, pkg]);
  else await q("insert into rates (size_band, package, amount) values ($1,$2,$3) on conflict (size_band, package) do update set amount = excluded.amount", [band, pkg, amount]);
}

// Shared across serverless instances, so a burst cannot slip past one instance's memory.
export async function rateLimited(bucket: string, max: number, minutes: number) {
  await q("delete from rate_hits where at < now() - interval '1 day'");
  const row = await one<{ n: number }>(`select count(*)::int as n from rate_hits where bucket = $1 and at > now() - ($2 || ' minutes')::interval`, [bucket, String(minutes)]);
  if ((row?.n ?? 0) >= max) return true;
  await q("insert into rate_hits (bucket) values ($1)", [bucket]);
  return false;
}
