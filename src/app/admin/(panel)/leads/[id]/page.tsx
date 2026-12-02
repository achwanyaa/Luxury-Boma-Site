import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import SendByHand from "@/components/admin/SendByHand";
import { propertyTypes, sizeBands } from "@/lib/content";
import { ago, kes, niceDate, niceTime, withinDay } from "@/lib/format";
import { requireAdmin } from "@/lib/server/auth";
import { addToCalendarLink } from "@/lib/server/calendar";
import { decide, packageName } from "@/lib/server/decide";
import { getLead, getRates, leadEvents, leadMessages, STATUSES } from "@/lib/server/leads";
import { leadQuotes } from "@/lib/server/quotes";
import { whatsappReady } from "@/lib/server/whatsapp";
import { propertyLine } from "@/lib/server/wording";
import { addNote, autoReply, bookShoot, clearFlag, saveLead, sendQuoteAction, sendReply, setStatus } from "../../../actions";

export default function LeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  return (
    <Suspense fallback={<p className="text-mute">Loading the lead…</p>}>
      <LeadView params={params} />
    </Suspense>
  );
}

const ONE_OFF = ["tour", "listing", "launch"] as const;

async function LeadView({ params }: Pick<PageProps<"/admin/leads/[id]">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const lead = await getLead(Number(id));
  if (!lead) notFound();
  const [messages, events, quotes, rates] = await Promise.all([leadMessages(lead.id), leadEvents(lead.id), leadQuotes(lead.id), getRates()]);
  const suggestion = decide(lead, rates);
  const suggested = suggestion.action === "quote" ? suggestion.package : (lead.package as (typeof ONE_OFF)[number]) || "tour";
  const stage = STATUSES.find((s) => s.id === lead.status)?.label ?? lead.status;
  const windowOpen = withinDay(lead.last_inbound_at);
  const shootDate = lead.booked_for ?? lead.shoot_date;
  const hidden = <input type="hidden" name="id" value={lead.id} />;
  // The newest reply that has been written but not sent yet.
  const waiting = [...messages].reverse().find((m) => m.direction === "out" && m.status !== "sent");

  return (
    <>
      <Link href="/admin" className="text-sm text-gold hover:text-cream">
        ← All leads
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="display text-4xl sm:text-5xl">{lead.name || `+${lead.phone}` || lead.ref}</h1>
          <p className="mt-2 text-mute">
            {propertyLine(lead) || "No property details yet"} · {lead.source} · {ago(lead.created_at)} · ref {lead.ref}
          </p>
        </div>
        <span className="rounded-full border border-gold/50 px-4 py-1.5 text-sm text-gold">{stage}</span>
      </div>

      {(lead.needs_you || waiting) && (
        <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 border-gold/70 p-5">
          <div>
            <p className="eyebrow">Needs you</p>
            <p className="mt-1 text-cream">{lead.needs_reason || "A reply is ready to send."}</p>
            {waiting && !lead.phone && <p className="mt-1 text-sm text-mute">Add their WhatsApp number under Details to send it.</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {waiting && lead.phone && <SendByHand primary leadId={lead.id} messageId={waiting.id} phone={lead.phone} text={waiting.link ? `${waiting.body}\n\nYour quote: ${waiting.link}` : waiting.body} />}
            <form action={clearFlag}>
              {hidden}
              <button type="submit" className="btn-line">
                Mark handled
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-8">
          <section className="card p-6">
            <h2 className="font-display text-2xl text-cream">Send a quote</h2>
            {suggestion.action === "escalate" && <p className="mt-2 text-sm text-mute">Not sent automatically: {suggestion.reason}</p>}
            {suggestion.action === "ask-size" && <p className="mt-2 text-sm text-mute">Set the property size below before quoting.</p>}
            <ActionForm action={sendQuoteAction} className="mt-4">
              {hidden}
              <div className="grid gap-2 sm:grid-cols-3">
                {ONE_OFF.map((p) => {
                  const amount = lead.size_band ? rates[lead.size_band]?.[p] : undefined;
                  return (
                    <label key={p} className="flex cursor-pointer flex-col rounded-xl border border-line bg-raised p-4 has-[:checked]:border-gold">
                      <span className="flex items-center gap-2 text-cream">
                        <input type="radio" name="package" value={p} defaultChecked={p === suggested} className="accent-[#dcb65e]" />
                        {packageName(p)}
                      </span>
                      <span className="mt-1 text-sm text-mute">{amount ? kes(amount) : "No price set"}</span>
                    </label>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Submit busy="Preparing the quote…">{quotes.length ? "Send a new quote" : "Send quote on WhatsApp"}</Submit>
                <span className="text-sm text-mute">Builds the PDF and sends it with the message.</span>
              </div>
            </ActionForm>
            {lead.status === "new" && quotes.length === 0 && suggestion.action === "quote" && (
              <form action={autoReply} className="mt-3">
                {hidden}
                <button type="submit" className="text-sm text-gold hover:text-cream">
                  Or let the pipeline choose and reply
                </button>
              </form>
            )}
            {quotes.length > 0 && (
              <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
                {quotes.map((quote) => (
                  <li key={quote.id} className="flex flex-wrap justify-between gap-3">
                    <span className="text-cream">
                      {quote.number} · {packageName(quote.package)} · {kes(quote.amount)}
                    </span>
                    <span className="text-mute">
                      {quote.sent_at ? `Sent ${ago(quote.sent_at)}` : "Not sent yet"} ·{" "}
                      <a href={`/q/${quote.token}`} target="_blank" rel="noopener noreferrer" className="text-gold hover:text-cream">
                        Open PDF
                      </a>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6">
            <h2 className="font-display text-2xl text-cream">Conversation</h2>
            {!whatsappReady() && <p className="mt-2 text-sm text-mute">Replies are written for you and wait here. One tap opens WhatsApp with the message ready to send.</p>}
            {whatsappReady() && lead.phone && !windowOpen && <p className="mt-2 text-sm text-mute">More than 24 hours since their last message, so WhatsApp will only deliver approved templates. Send by hand below.</p>}
            <ul className="mt-4 space-y-3">
              {messages.length === 0 && <li className="text-sm text-mute">No messages yet.</li>}
              {messages.map((m) => (
                <li key={m.id} className={`max-w-[92%] rounded-xl border p-3 text-sm ${m.direction === "in" ? "border-line bg-raised" : "ml-auto border-gold/40 bg-gold/10"}`}>
                  <p className="whitespace-pre-wrap text-cream">{m.body}</p>
                  {m.link && (
                    <a href={m.link} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-gold hover:text-cream">
                      Quote PDF
                    </a>
                  )}
                  <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-mute">
                    <span>
                      {m.direction === "in" ? "Client" : "Luxuryboma"} · {niceTime(m.created_at)}
                      {m.direction === "out" && m.status !== "sent" ? ` · ${m.status === "queued" ? "not sent yet" : "failed"}` : ""}
                    </span>
                    {m.direction === "out" && m.status !== "sent" && lead.phone && (
                      <>
                        <SendByHand leadId={lead.id} messageId={m.id} phone={lead.phone} text={m.link ? `${m.body}\n\nYour quote: ${m.link}` : m.body} />
                      </>
                    )}
                  </p>
                </li>
              ))}
            </ul>
            <ActionForm action={sendReply} className="mt-5 border-t border-line pt-5">
              {hidden}
              <label htmlFor="body" className="text-sm text-mute">
                Reply yourself
              </label>
              <textarea id="body" name="body" rows={3} className="field mt-2" placeholder="Write a message to the client" />
              <div className="mt-3">
                <Submit className="btn-line" busy="Sending…">
                  Send reply
                </Submit>
              </div>
            </ActionForm>
          </section>
        </div>

        <div className="space-y-8">
          <section className="card p-6">
            <h2 className="font-display text-2xl text-cream">Shoot</h2>
            {lead.booked_for ? <p className="mt-2 text-cream">Booked for {niceDate(lead.booked_for)}</p> : lead.shoot_date ? <p className="mt-2 text-mute">Client asked for {niceDate(lead.shoot_date)}</p> : null}
            <ActionForm action={bookShoot} className="mt-4">
              {hidden}
              <input type="date" name="date" defaultValue={shootDate ?? ""} className="field [color-scheme:dark]" aria-label="Shoot date" />
              <label className="mt-3 flex items-center gap-2 text-sm text-mute">
                <input type="checkbox" name="tell" defaultChecked className="accent-[#dcb65e]" /> Tell the client on WhatsApp
              </label>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <Submit busy="Booking…">{lead.booked_for ? "Change the date" : "Confirm the shoot"}</Submit>
                {shootDate && (
                  <a
                    href={addToCalendarLink({ date: shootDate, title: `Luxuryboma shoot: ${lead.name || lead.ref}`, details: `${packageName(lead.package)} · ${propertyLine(lead)}`, location: lead.location })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-gold hover:text-cream"
                  >
                    Add to Google Calendar
                  </a>
                )}
              </div>
            </ActionForm>
          </section>

          <section className="card p-6">
            <h2 className="font-display text-2xl text-cream">Stage</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {STATUSES.filter((s) => s.id !== "lost").map((s) => (
                <form key={s.id} action={setStatus}>
                  {hidden}
                  <input type="hidden" name="status" value={s.id} />
                  <button type="submit" className={`chip ${lead.status === s.id ? "chip-on" : ""}`} aria-pressed={lead.status === s.id}>
                    {s.label}
                  </button>
                </form>
              ))}
            </div>
            <form action={setStatus} className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              {hidden}
              <input type="hidden" name="status" value="lost" />
              <input name="reason" className="field min-w-0 flex-1" placeholder="Why it was lost (price, timing, went quiet)" defaultValue={lead.lost_reason} aria-label="Reason lost" />
              <button type="submit" className="btn-line">
                Mark lost
              </button>
            </form>
          </section>

          <section className="card p-6">
            <h2 className="font-display text-2xl text-cream">Details</h2>
            <ActionForm action={saveLead} className="mt-4 space-y-3">
              {hidden}
              <Field label="Name" name="name" value={lead.name} />
              <Field label="Company" name="company" value={lead.company} />
              <Field label="WhatsApp number" name="phone" value={lead.phone ? `+${lead.phone}` : ""} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Select label="Property type" name="property_type" value={lead.property_type} options={propertyTypes.map((p) => ({ value: p, label: p }))} />
                <Select label="Size" name="size_band" value={lead.size_band} options={sizeBands.map((b) => ({ value: b.id, label: b.label }))} />
              </div>
              <Field label="Location" name="location" value={lead.location} />
              <Field label="Preferred shoot date" name="shoot_date" value={lead.shoot_date ?? ""} type="date" />
              <div>
                <label htmlFor="notes" className="text-sm text-mute">
                  Notes from the client
                </label>
                <textarea id="notes" name="notes" rows={3} defaultValue={lead.notes} className="field mt-1" />
              </div>
              {lead.wants.length > 0 && <p className="text-sm text-mute">Asked for: {lead.wants.join(", ")}</p>}
              <Submit className="btn-line" busy="Saving…">
                Save details
              </Submit>
            </ActionForm>
          </section>

          <section className="card p-6">
            <h2 className="font-display text-2xl text-cream">History</h2>
            <form action={addNote} className="mt-4 flex gap-2">
              {hidden}
              <input name="note" className="field min-w-0 flex-1" placeholder="Add a note" aria-label="Note" />
              <button type="submit" className="btn-line">
                Add
              </button>
            </form>
            <ul className="mt-4 space-y-2 text-sm">
              {events.map((e) => (
                <li key={e.id} className="flex justify-between gap-4 border-t border-line pt-2">
                  <span className="text-cream">{e.text}</span>
                  <span className="shrink-0 text-mute">{niceTime(e.created_at)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

function Field({ label, name, value, type = "text" }: { label: string; name: string; value: string; type?: string }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm text-mute">
        {label}
      </label>
      <input id={name} name={name} type={type} defaultValue={value} className={`field mt-1 ${type === "date" ? "[color-scheme:dark]" : ""}`} />
    </div>
  );
}

function Select({ label, name, value, options }: { label: string; name: string; value: string; options: { value: string; label: string }[] }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm text-mute">
        {label}
      </label>
      <select id={name} name={name} defaultValue={value} className="field mt-1 [color-scheme:dark]">
        <option value="">Not set</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
