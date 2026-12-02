import { site } from "@/lib/site";
import { one, q } from "./db";
import { normPhone } from "./leads";

// Outbound: businesses worth contacting before they have contacted us.
// Nothing is ever sent from here on its own. Each message is opened in WhatsApp
// by the owner and sent from their own number, one prospect at a time.

export const PROSPECT_KINDS = [
  { id: "agency", label: "Estate agency" },
  { id: "developer", label: "Developer" },
  { id: "host", label: "Short-stay host" },
  { id: "showroom", label: "Showroom or business" },
] as const;
export type ProspectKind = (typeof PROSPECT_KINDS)[number]["id"];

export const PROSPECT_STATUSES = [
  { id: "new", label: "To contact" },
  { id: "messaged", label: "Messaged" },
  { id: "replied", label: "Replied" },
  { id: "converted", label: "Now a lead" },
  { id: "closed", label: "Not interested" },
] as const;
export type ProspectStatus = (typeof PROSPECT_STATUSES)[number]["id"];

export type Prospect = {
  id: number;
  created_at: Date;
  updated_at: Date;
  status: ProspectStatus;
  kind: ProspectKind;
  name: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  area: string;
  notes: string;
  source: string;
  place_id: string | null;
  message: string;
  contacted_at: Date | null;
  contacts: number;
  follow_up_at: Date | null;
  lead_id: number | null;
};

// A safe number of first messages a day from a personal WhatsApp number.
export const DAILY_LIMIT = 20;
const FOLLOW_UP_DAYS = 3;
const MAX_CONTACTS = 2;

const first = (name: string) => name.trim().split(/\s+/)[0] || "";

// The opening message, written for the kind of business. The owner can edit it before sending.
export function opener(p: Pick<Prospect, "kind" | "name" | "company" | "area">) {
  const hello = first(p.name) ? `Hello ${first(p.name)}` : "Hello";
  const who = p.company || "your team";
  const where = p.area ? ` in ${p.area}` : "";
  const intro = `${hello}, this is Luxuryboma, a real estate media studio in Nairobi.`;
  const work = `You can walk through some of our work here: ${site.url}/work`;
  if (p.kind === "developer") {
    return `${intro} We make walkable virtual tours, floor plans and film so buyers can view a unit before they visit, or before it is furnished.\n\n${work}\n\nDoes ${who} have a show unit or a project${where} coming to market that a tour would help sell?`;
  }
  if (p.kind === "host") {
    return `${intro} We make walkable virtual tours so guests can see a stay properly before they book.\n\n${work}\n\nWould a tour of your property${where} be useful for your listing?`;
  }
  if (p.kind === "showroom") {
    return `${intro} We make walkable virtual tours so customers can look around a space online before they visit.\n\n${work}\n\nWould a tour of ${who} be useful for your website and social pages?`;
  }
  return `${intro} We make walkable virtual tours and floor plans so buyers and tenants can view a property before the viewing, which saves agents wasted trips.\n\n${work}\n\nWould a tour help with any of the current listings at ${p.company || "your agency"}${where}?`;
}

export function followUp(p: Pick<Prospect, "name" | "company">) {
  const hello = first(p.name) ? `Hello ${first(p.name)}` : "Hello";
  return `${hello}, following up on my message about virtual tours${p.company ? ` for ${p.company}` : ""}. If there is one property you would like to try it on, tell me its size and location and I will send a quote. If it is not for you, just say so and I will not message again.`;
}

// The message to send next: the saved (possibly edited) opener first, then one follow-up.
export function nextMessage(p: Prospect) {
  return p.contacts === 0 ? p.message || opener(p) : followUp(p);
}

export const followUpDue = (p: Prospect) => p.status === "messaged" && p.contacts < MAX_CONTACTS && Boolean(p.follow_up_at) && new Date(p.follow_up_at!).getTime() <= Date.now();

export type ProspectInput = Partial<Pick<Prospect, "kind" | "name" | "company" | "phone" | "email" | "website" | "area" | "notes" | "source" | "place_id">>;

// Adds a prospect unless the same phone number or place is already listed.
export async function addProspect(input: ProspectInput) {
  const phone = normPhone(input.phone ?? "");
  if (!input.company && !input.name) return false;
  if (phone && (await one("select 1 from prospects where phone = $1", [phone]))) return false;
  if (phone && (await one("select 1 from leads where phone = $1", [phone]))) return false; // already a lead
  const kind = PROSPECT_KINDS.find((k) => k.id === input.kind)?.id ?? "agency";
  const rows = await q(
    `insert into prospects (kind, name, company, phone, email, website, area, notes, source, place_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict (place_id) do nothing returning id`,
    [kind, input.name ?? "", input.company ?? "", phone, input.email ?? "", input.website ?? "", input.area ?? "", input.notes ?? "", input.source ?? "manual", input.place_id || null],
  );
  return rows.length > 0;
}

export async function listProspects() {
  return q<Prospect>("select * from prospects order by (status = 'replied') desc, (status = 'new') desc, updated_at desc limit 600");
}

export async function getProspect(id: number) {
  return one<Prospect>("select * from prospects where id = $1", [id]);
}

export async function sentToday() {
  const row = await one<{ n: number }>("select count(*)::int as n from prospects where contacted_at > now() - interval '20 hours'");
  return row?.n ?? 0;
}

export async function recordSent(id: number, message: string) {
  const p = await getProspect(id);
  if (!p) return;
  const contacts = p.contacts + 1;
  await q(
    `update prospects set status = 'messaged', contacts = $2, contacted_at = now(), updated_at = now(),
       message = case when $2 = 1 then $3 else message end,
       follow_up_at = case when $2 < $4 then now() + ($5 || ' days')::interval else null end
     where id = $1`,
    [id, contacts, message, MAX_CONTACTS, String(FOLLOW_UP_DAYS)],
  );
}

export async function setProspectStatus(id: number, status: ProspectStatus, leadId?: number) {
  await q("update prospects set status = $2, follow_up_at = null, lead_id = coalesce($3, lead_id), updated_at = now() where id = $1", [id, status, leadId ?? null]);
}

export async function removeProspect(id: number) {
  await q("delete from prospects where id = $1 and status = 'new'", [id]);
}

// Pasted lists: one prospect per line, as "Company, Phone, Area, Contact name, Notes".
// Only the company is required; the phone number may sit in any position.
export function parseList(text: string): ProspectInput[] {
  const out: ProspectInput[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const parts = raw.split(/[,\t;|]/).map((x) => x.trim()).filter(Boolean);
    if (parts.length === 0) continue;
    const phoneAt = parts.findIndex((x) => /^\+?[\d\s()-]{9,16}$/.test(x));
    const phone = phoneAt >= 0 ? parts.splice(phoneAt, 1)[0] : "";
    const siteAt = parts.findIndex((x) => /^(https?:\/\/|www\.)|\.(co\.ke|com|ke|africa)\b/i.test(x) && !x.includes("@"));
    const website = siteAt >= 0 ? parts.splice(siteAt, 1)[0] : "";
    const mailAt = parts.findIndex((x) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(x));
    const email = mailAt >= 0 ? parts.splice(mailAt, 1)[0] : "";
    const [company = "", area = "", name = "", ...rest] = parts;
    if (!company) continue;
    out.push({ company: company.slice(0, 100), phone, website: website.slice(0, 200), email: email.slice(0, 120), area: area.slice(0, 80), name: name.slice(0, 80), notes: rest.join(", ").slice(0, 300), source: "pasted list" });
  }
  return out.slice(0, 200);
}

// Finds businesses through Google's Places service (needs GOOGLE_PLACES_KEY). It returns
// each business's public name, address, phone and website, as shown on Google Maps.
export const finderReady = () => Boolean(process.env.GOOGLE_PLACES_KEY);

export async function findPlaces(search: string, kind: ProspectKind, area: string): Promise<{ ok: true; found: number; added: number } | { ok: false; error: string }> {
  if (!finderReady()) return { ok: false, error: "The finder is not connected yet." };
  try {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": process.env.GOOGLE_PLACES_KEY!,
        "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.websiteUri",
      },
      body: JSON.stringify({ textQuery: search, regionCode: "KE", maxResultCount: 20 }),
    });
    const data = (await res.json()) as {
      places?: { id: string; displayName?: { text?: string }; formattedAddress?: string; internationalPhoneNumber?: string; websiteUri?: string }[];
      error?: { message?: string };
    };
    if (!res.ok) return { ok: false, error: data.error?.message || `Google replied ${res.status}` };
    let added = 0;
    for (const place of data.places ?? []) {
      const ok = await addProspect({
        kind,
        company: place.displayName?.text ?? "",
        phone: place.internationalPhoneNumber ?? "",
        website: place.websiteUri ?? "",
        area,
        notes: place.formattedAddress ?? "",
        source: "Google Maps",
        place_id: place.id,
      });
      if (ok) added++;
    }
    return { ok: true, found: data.places?.length ?? 0, added };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not reach Google" };
  }
}
