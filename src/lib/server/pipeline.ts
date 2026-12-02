import { parseEnquiry, guessBand } from "@/lib/enquiry";
import { site } from "@/lib/site";
import { q } from "./db";
import { decide, isVacant, packageName, type OneOff } from "./decide";
import { addEvent, addMessage, createLead, flag, getLead, getRates, getSettings, leadByRef, openLeadByPhone, updateLead, type Lead, type LeadInput } from "./leads";
import { createQuote, leadQuotes, markQuoteSent, type Quote } from "./quotes";
import { sendDocument, sendTemplate, sendText, whatsappReady, type Inbound } from "./whatsapp";
import { acceptedMessage, askSizeMessage, followUpMessage, greetingMessage, holdingMessage, quoteMessage } from "./wording";

// The lead pipeline: enquiry in, the right reply out, and the owner told only when needed.

const DAY = 86400000;
export const quoteLink = (quote: Pick<Quote, "token">) => `${site.url}/q/${quote.token}`;

// WhatsApp lets a business write freely for 24 hours after the client's last message.
const windowOpen = (lead: Lead) => Boolean(lead.last_inbound_at && Date.now() - new Date(lead.last_inbound_at).getTime() < DAY - 10 * 60000);

// Sends one message and records it. With WhatsApp not connected, or the client's 24 hours
// over, the message is kept as "queued" so the panel can offer it as a one-tap send.
export async function deliver(lead: Lead, body: string, doc?: { link: string; filename: string }) {
  let status = "queued";
  let waId: string | null = null;
  if (whatsappReady() && lead.phone && windowOpen(lead)) {
    const text = await sendText(lead.phone, body);
    status = text.ok ? "sent" : "failed";
    if (text.ok) waId = text.id || null;
    else await addEvent(lead.id, `WhatsApp did not accept the message: ${text.error}`);
    if (text.ok && doc) {
      const file = await sendDocument(lead.phone, doc.link, doc.filename);
      if (!file.ok) await addEvent(lead.id, `WhatsApp did not accept the PDF: ${file.error}`);
    }
  }
  await addMessage({ leadId: lead.id, direction: "out", body, kind: doc ? "quote" : "text", link: doc?.link ?? "", waId, status });
  return status;
}

// Tells the owner on WhatsApp that a lead needs them. Best effort: the panel always shows it.
async function alertOwner(lead: Lead, reason: string) {
  const owner = process.env.OWNER_WHATSAPP;
  if (!owner || !whatsappReady()) return;
  const text = `Luxuryboma lead needs you: ${lead.name || lead.phone || lead.ref}. ${reason}\n${site.url}/admin/leads/${lead.id}`;
  const sent = await sendText(owner, text);
  if (!sent.ok && process.env.WHATSAPP_ALERT_TEMPLATE) await sendTemplate(owner, process.env.WHATSAPP_ALERT_TEMPLATE, [lead.name || lead.ref, reason]);
}

async function escalate(lead: Lead, reason: string, tellClient = true) {
  const already = lead.needs_you;
  await flag(lead.id, reason);
  // A "we will reply shortly" note only makes sense when it can go out on its own.
  if (tellClient && !already && whatsappReady()) await deliver(lead, holdingMessage(lead));
  await alertOwner(lead, reason);
}

// Builds a quote for the lead and sends it. `forced` is the owner choosing a package by hand.
export async function sendQuote(leadId: number, forced?: OneOff): Promise<{ ok: boolean; message: string }> {
  const lead = await getLead(leadId);
  if (!lead) return { ok: false, message: "Lead not found." };
  const [rates, settings] = await Promise.all([getRates(), getSettings()]);
  const d = decide(lead, rates, forced);
  if (d.action === "ask-size") return { ok: false, message: "Set the property size first." };
  if (d.action === "escalate") return { ok: false, message: d.reason };

  const quote = await createQuote(lead, d, settings.hostingRenewal, isVacant(lead));
  const status = await deliver(lead, quoteMessage(lead, quote, settings), { link: quoteLink(quote), filename: `${quote.number}-luxuryboma-quote.pdf` });
  if (status === "sent") await markQuoteSent(quote.id);
  await updateLead(lead.id, {
    status: lead.status === "new" ? "quoted" : lead.status,
    package: d.package,
    needs_you: Boolean(d.note) || status !== "sent",
    needs_reason: d.note ? `Quoted ${packageName(d.package)}; ${d.note}.` : status !== "sent" ? "Quote is ready: send it from here." : "",
    next_follow_up_at: new Date(Date.now() + settings.followUpDays * DAY),
    follow_ups: 0,
  });
  await addEvent(lead.id, `Quote ${quote.number} (${packageName(d.package)}, KES ${d.amount.toLocaleString("en-KE")}) ${status === "sent" ? "sent on WhatsApp" : "prepared"}.`);
  return { ok: true, message: status === "sent" ? `Quote ${quote.number} sent.` : `Quote ${quote.number} is ready to send.` };
}

// Decides the first reply to a new or updated enquiry.
export async function respond(leadId: number) {
  const lead = await getLead(leadId);
  if (!lead) return;
  const [rates, settings] = await Promise.all([getRates(), getSettings()]);
  const d = decide(lead, rates);
  if (d.action === "ask-size") {
    const status = await deliver(lead, askSizeMessage(lead));
    if (status !== "sent") await flag(lead.id, "Size is missing: a question to the client is ready to send.");
    return;
  }
  if (d.action === "escalate") return void (await escalate(lead, d.reason));
  if (!settings.autoSend) return void (await escalate(lead, `Quote for ${packageName(d.package)} is ready: check and send.`, false));
  await sendQuote(lead.id);
}

const YES = /\b(yes|yeah|yep|ok|okay|sawa|go ahead|proceed|confirm|confirmed|let'?s do it|book it|deal)\b/i;

// Handles one WhatsApp message from a client.
export async function handleInbound(m: Inbound) {
  const parsed = parseEnquiry(m.text);
  let lead = (parsed?.ref ? await leadByRef(parsed.ref) : undefined) ?? (await openLeadByPhone(m.from));

  if (parsed) {
    const fields: LeadInput = {
      phone: m.from,
      name: parsed.name || lead?.name || m.name,
      property_type: parsed.propertyType || lead?.property_type || "",
      size_band: parsed.sizeBand || lead?.size_band || "",
      size_text: parsed.sizeText || lead?.size_text || "",
      location: parsed.location || lead?.location || "",
      wants: parsed.wants.length ? parsed.wants : (lead?.wants ?? []),
      shoot_date: parsed.shootDate || lead?.shoot_date || null,
      notes: parsed.notes || lead?.notes || "",
    };
    // A fresh enquiry from someone already quoted is a new piece of work.
    if (!lead || lead.status !== "new") lead = await createLead({ ...fields, source: "website" });
    else await updateLead(lead.id, fields);
    if (!(await addMessage({ leadId: lead.id, direction: "in", body: m.text, waId: m.waId }))) return;
    return respond(lead.id);
  }

  if (!lead) {
    lead = await createLead({ source: "whatsapp", phone: m.from, name: m.name });
    if (!(await addMessage({ leadId: lead.id, direction: "in", body: m.text, waId: m.waId }))) return;
    return void (await deliver((await getLead(lead.id))!, greetingMessage(m.name)));
  }

  if (!(await addMessage({ leadId: lead.id, direction: "in", body: m.text, waId: m.waId }))) return;
  if (!lead.phone) await updateLead(lead.id, { phone: m.from });
  lead = (await getLead(lead.id))!;

  // Still waiting for the size: try to read it from this reply.
  if (lead.status === "new" && !lead.size_band) {
    const band = guessBand(m.text, lead.property_type);
    if (band) {
      await updateLead(lead.id, { size_band: band, size_text: m.text.slice(0, 80) });
      return respond(lead.id);
    }
  }

  // Quoted, and the reply names a package or says yes: take it as accepted.
  if (lead.status === "quoted") {
    const quote = (await leadQuotes(lead.id))[0];
    const named = (["launch", "listing", "tour"] as OneOff[]).find((id) => new RegExp(`\\b${id}\\b`, "i").test(m.text));
    const question = /\?|how much|price|cost|discount|negotia|expensive|cheaper|reduce/i.test(m.text);
    if (quote && !question && (named || YES.test(m.text))) {
      const pkg = named ?? (quote.package as OneOff);
      const rates = await getRates();
      const amount = pkg === quote.package ? quote.amount : pkg === quote.upsell_package ? quote.upsell_amount : rates[quote.size_band]?.[pkg];
      if (amount) {
        const settings = await getSettings();
        await updateLead(lead.id, { status: "accepted", package: pkg, next_follow_up_at: null });
        await addEvent(lead.id, `Accepted ${packageName(pkg)} at KES ${amount.toLocaleString("en-KE")}.`);
        await deliver(lead, acceptedMessage(lead, pkg, amount, settings));
        return void (await escalate((await getLead(lead.id))!, `Accepted ${packageName(pkg)}: confirm the deposit and book the shoot.`, false));
      }
    }
  }

  await escalate(lead, `Replied: "${m.text.slice(0, 120)}"`);
}

// Once a day: nudge quoted leads that have gone quiet, and stop after the set number of nudges.
export async function runFollowUps() {
  const settings = await getSettings();
  const due = await q<{ id: number }>("select id from leads where status = 'quoted' and next_follow_up_at is not null and next_follow_up_at <= now() order by id limit 40");
  let sent = 0;
  let flagged = 0;
  for (const row of due) {
    const lead = await getLead(row.id);
    if (!lead) continue;
    if (lead.follow_ups >= settings.maxFollowUps) {
      await updateLead(lead.id, { next_follow_up_at: null });
      await flag(lead.id, "No reply after follow-ups: call them or mark as lost.");
      flagged++;
      continue;
    }
    const round = lead.follow_ups + 1;
    const body = followUpMessage(lead, round);
    let status = "queued";
    const template = process.env.WHATSAPP_FOLLOWUP_TEMPLATE;
    if (!windowOpen(lead) && template && whatsappReady() && lead.phone) {
      const res = await sendTemplate(lead.phone, template, [lead.name.split(/\s+/)[0] || "there"]);
      status = res.ok ? "sent" : "failed";
      await addMessage({ leadId: lead.id, direction: "out", body, waId: res.ok ? res.id || null : null, status });
    } else {
      status = await deliver(lead, body);
    }
    await updateLead(lead.id, { follow_ups: round, next_follow_up_at: new Date(Date.now() + settings.followUpDays * DAY) });
    if (status === "sent") sent++;
    else {
      await flag(lead.id, "Follow-up is due: send it from here.");
      flagged++;
    }
  }
  return { due: due.length, sent, flagged };
}
