"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { packages, propertyTypes, sizeBands, type SizeBand } from "@/lib/content";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/server/auth";
import { saveShoot } from "@/lib/server/calendar";
import { q } from "@/lib/server/db";
import { packageName, type OneOff } from "@/lib/server/decide";
import { addEvent, createLead, getLead, rateLimited, setRate, setSetting, updateLead, STATUSES, type Status } from "@/lib/server/leads";
import { deliver, respond, sendQuote } from "@/lib/server/pipeline";
import { addProspect, findPlaces, getProspect, parseList, PROSPECT_KINDS, PROSPECT_STATUSES, recordSent, removeProspect, setProspectStatus, type ProspectKind } from "@/lib/server/prospects";
import { bookedMessage, propertyLine } from "@/lib/server/wording";

export type FormState = { error?: string; notice?: string };

const str = (fd: FormData, key: string, max = 600) => String(fd.get(key) ?? "").trim().slice(0, max);
const leadId = (fd: FormData) => Number(fd.get("id"));
const isoDate = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await rateLimited("admin-login", 8, 15)) return { error: "Too many attempts. Wait 15 minutes and try again." };
  if (!passwordMatches(str(fd, "password", 200))) return { error: "That password is not right." };
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function addLead(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const name = str(fd, "name", 80);
  if (!name) return { error: "Enter the client's name." };
  const lead = await createLead({
    source: str(fd, "source", 20) || "call",
    name,
    company: str(fd, "company", 80),
    phone: str(fd, "phone", 20),
    property_type: propertyTypes.find((p) => p === str(fd, "property_type")) ?? "",
    size_band: (sizeBands.find((b) => b.id === str(fd, "size_band"))?.id ?? "") as SizeBand | "",
    location: str(fd, "location", 120),
    wants: [packages.find((p) => p.id === str(fd, "package"))?.name ?? "Not sure yet"],
    shoot_date: isoDate(str(fd, "shoot_date")) || null,
    notes: str(fd, "notes"),
  });
  redirect(`/admin/leads/${lead.id}`);
}

export async function saveLead(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  await updateLead(leadId(fd), {
    name: str(fd, "name", 80),
    company: str(fd, "company", 80),
    phone: str(fd, "phone", 20),
    property_type: propertyTypes.find((p) => p === str(fd, "property_type")) ?? "",
    size_band: (sizeBands.find((b) => b.id === str(fd, "size_band"))?.id ?? "") as SizeBand | "",
    location: str(fd, "location", 120),
    shoot_date: isoDate(str(fd, "shoot_date")) || null,
    notes: str(fd, "notes"),
  });
  refresh();
  return { notice: "Saved." };
}

// The main button: build the quote for the chosen package and send it on WhatsApp.
export async function sendQuoteAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const pkg = (["tour", "listing", "launch"] as OneOff[]).find((p) => p === str(fd, "package"));
  if (!pkg) return { error: "Choose a package." };
  const result = await sendQuote(leadId(fd), pkg);
  refresh();
  return result.ok ? { notice: result.message } : { error: result.message };
}

export async function autoReply(fd: FormData) {
  await requireAdmin();
  await respond(leadId(fd));
  refresh();
}

export async function sendReply(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const body = str(fd, "body", 2000);
  const lead = await getLead(leadId(fd));
  if (!lead || !body) return { error: "Write a message first." };
  const status = await deliver(lead, body);
  refresh();
  return status === "sent" ? { notice: "Sent." } : { notice: "Saved below. Tap “Send in WhatsApp” to send it yourself." };
}

// A queued message was sent by hand from the owner's own WhatsApp.
export async function markSent(fd: FormData) {
  await requireAdmin();
  await q("update messages set status = 'sent' where id = $1 and lead_id = $2", [Number(fd.get("message")), leadId(fd)]);
  await q("update quotes set sent_at = now() where lead_id = $1 and sent_at is null", [leadId(fd)]);
  const left = await q("select 1 from messages where lead_id = $1 and direction = 'out' and status <> 'sent' limit 1", [leadId(fd)]);
  const lead = await getLead(leadId(fd));
  const wasWaiting = /ready to send|send it from here/i.test(lead?.needs_reason ?? "");
  await updateLead(leadId(fd), { last_outbound_at: new Date(), ...(left.length === 0 && wasWaiting ? { needs_you: false, needs_reason: "" } : {}) });
  await addEvent(leadId(fd), "Sent on WhatsApp by hand.");
  refresh();
}

export async function setStatus(fd: FormData) {
  await requireAdmin();
  const status = STATUSES.find((s) => s.id === str(fd, "status"))?.id as Status | undefined;
  if (!status) return;
  await updateLead(leadId(fd), { status, lost_reason: status === "lost" ? str(fd, "reason", 200) : "", ...(status !== "quoted" ? { next_follow_up_at: null } : {}) });
  await addEvent(leadId(fd), `Marked ${STATUSES.find((s) => s.id === status)!.label.toLowerCase()}${status === "lost" && str(fd, "reason") ? `: ${str(fd, "reason", 200)}` : ""}.`);
  refresh();
}

export async function clearFlag(fd: FormData) {
  await requireAdmin();
  await updateLead(leadId(fd), { needs_you: false, needs_reason: "" });
  await addEvent(leadId(fd), "Handled.");
  refresh();
}

// Confirms the shoot date: calendar entry, status, and a confirmation to the client.
export async function bookShoot(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const date = isoDate(str(fd, "date"));
  const lead = await getLead(leadId(fd));
  if (!lead || !date) return { error: "Choose a date." };
  const saved = await saveShoot(
    { date, title: `Luxuryboma shoot: ${lead.name || lead.ref}`, details: `${packageName(lead.package) || "Shoot"} · ${propertyLine(lead)}\nWhatsApp +${lead.phone}\n${lead.notes}`.trim(), location: lead.location },
    lead.calendar_event_id || undefined,
  );
  await updateLead(lead.id, { status: "booked", booked_for: date, needs_you: false, needs_reason: "", next_follow_up_at: null, ...(saved.ok ? { calendar_event_id: saved.id } : {}) });
  await addEvent(lead.id, `Shoot booked for ${date}${saved.ok ? ", added to Google Calendar" : ""}.`);
  if (fd.get("tell") === "on") await deliver((await getLead(lead.id))!, bookedMessage(lead, date));
  refresh();
  return { notice: saved.ok ? "Booked and added to your calendar." : saved.error === "not-configured" ? "Booked. Use the calendar link to add it to Google Calendar." : `Booked, but Google Calendar said: ${saved.error}` };
}

export async function addNote(fd: FormData) {
  await requireAdmin();
  const note = str(fd, "note", 500);
  if (note) await addEvent(leadId(fd), `Note: ${note}`);
  refresh();
}

export async function saveSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  await setSetting("auto_send", fd.get("auto_send") === "on");
  await setSetting("payment_details", str(fd, "payment_details", 400));
  await setSetting("hosting_renewal", Math.max(0, Math.round(Number(fd.get("hosting_renewal")) || 0)));
  await setSetting("follow_up_days", Math.min(14, Math.max(1, Math.round(Number(fd.get("follow_up_days")) || 2))));
  await setSetting("max_follow_ups", Math.min(5, Math.max(0, Math.round(Number(fd.get("max_follow_ups")) || 0))));
  for (const band of sizeBands) {
    for (const pkg of ["tour", "listing", "launch"]) {
      const raw = fd.get(`rate:${band.id}:${pkg}`);
      if (raw !== null) await setRate(band.id, pkg, Math.max(0, Math.round(Number(String(raw).replace(/[^\d.]/g, "")) || 0)));
    }
  }
  refresh();
  return { notice: "Saved." };
}

// ---- Prospects (outbound) ----

export async function addProspectAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const company = str(fd, "company", 100);
  if (!company) return { error: "Enter the business name." };
  const added = await addProspect({
    kind: str(fd, "kind", 20) as ProspectKind,
    company,
    name: str(fd, "name", 80),
    phone: str(fd, "phone", 20),
    area: str(fd, "area", 80),
    website: str(fd, "website", 200),
    notes: str(fd, "notes", 300),
  });
  refresh();
  return added ? { notice: `${company} added.` } : { error: "That number is already on your list or is already a lead." };
}

export async function importProspects(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const kind = str(fd, "kind", 20) as ProspectKind;
  const rows = parseList(String(fd.get("list") ?? "").slice(0, 40000));
  if (rows.length === 0) return { error: "Paste at least one line: Company, Phone, Area." };
  let added = 0;
  for (const row of rows) if (await addProspect({ ...row, kind })) added++;
  refresh();
  return { notice: `${added} added${rows.length - added ? `, ${rows.length - added} skipped as already listed` : ""}.` };
}

export async function findProspects(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const area = str(fd, "area", 80);
  const kind = (PROSPECT_KINDS.find((k) => k.id === str(fd, "kind", 20))?.id ?? "agency") as ProspectKind;
  if (!area) return { error: "Enter an area, such as Kilimani." };
  const what = { agency: "real estate agents", developer: "property developers", host: "serviced apartments", showroom: "showrooms" }[kind];
  const result = await findPlaces(`${what} in ${area}, Kenya`, kind, area);
  refresh();
  return result.ok ? { notice: `Found ${result.found}, added ${result.added} new.` } : { error: result.error };
}

// Called as WhatsApp opens with the message: records it and schedules one follow-up.
export async function prospectSent(id: number, message: string) {
  await requireAdmin();
  await recordSent(id, message.slice(0, 2000));
  refresh();
}

export async function prospectStatus(fd: FormData) {
  await requireAdmin();
  const status = PROSPECT_STATUSES.find((s) => s.id === str(fd, "status", 20))?.id;
  if (status) await setProspectStatus(Number(fd.get("id")), status);
  refresh();
}

export async function deleteProspect(fd: FormData) {
  await requireAdmin();
  await removeProspect(Number(fd.get("id")));
  refresh();
}

// They replied with interest: move them into the lead pipeline.
export async function convertProspect(fd: FormData) {
  await requireAdmin();
  const p = await getProspect(Number(fd.get("id")));
  if (!p) return;
  const lead = await createLead({ source: "outbound", name: p.name || p.company, company: p.company, phone: p.phone, location: p.area, notes: p.notes });
  await setProspectStatus(p.id, "converted", lead.id);
  redirect(`/admin/leads/${lead.id}`);
}
