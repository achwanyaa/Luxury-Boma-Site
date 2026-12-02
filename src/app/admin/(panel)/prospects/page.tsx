import Link from "next/link";
import { Suspense } from "react";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import ProspectMessage from "@/components/admin/ProspectMessage";
import { ago } from "@/lib/format";
import { requireAdmin } from "@/lib/server/auth";
import { DAILY_LIMIT, finderReady, followUpDue, listProspects, nextMessage, PROSPECT_KINDS, PROSPECT_STATUSES, sentToday, type Prospect } from "@/lib/server/prospects";
import { addProspectAction, convertProspect, deleteProspect, findProspects, importProspects, prospectStatus } from "../../actions";

export default function ProspectsPage({ searchParams }: PageProps<"/admin/prospects">) {
  return (
    <>
      <p className="eyebrow">Outbound</p>
      <h1 className="display mt-2 text-4xl sm:text-5xl">Prospects</h1>
      <p className="mt-3 max-w-2xl text-mute">Agencies, developers and hosts worth contacting. Each message opens in your own WhatsApp for you to send; nothing goes out on its own.</p>
      <Suspense fallback={<p className="mt-10 text-mute">Loading prospects…</p>}>
        <Prospects searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Prospects({ searchParams }: Pick<PageProps<"/admin/prospects">, "searchParams">) {
  await requireAdmin();
  const { show } = await searchParams;
  const [all, today] = await Promise.all([listProspects(), sentToday()]);
  const due = all.filter(followUpDue);
  const filter = PROSPECT_STATUSES.find((s) => s.id === show)?.id ?? (show === "due" ? "due" : "new");
  const shown = filter === "due" ? due : all.filter((p) => p.status === filter);
  const count = (id: string) => all.filter((p) => p.status === id).length;
  const left = Math.max(0, DAILY_LIMIT - today);

  return (
    <>
      <div className="card mt-7 flex flex-wrap items-center justify-between gap-3 p-5">
        <p className="text-cream">
          {today} sent in the last day · {left > 0 ? `${left} more is a safe number today` : "that is enough for today"}
        </p>
        <p className="text-sm text-mute">Keeping to about {DAILY_LIMIT} first messages a day protects your WhatsApp number from being reported.</p>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Filter prospects">
        {PROSPECT_STATUSES.map((s) => (
          <Link key={s.id} href={`/admin/prospects?show=${s.id}`} className={`chip ${filter === s.id ? "chip-on" : ""}`}>
            {s.label} {count(s.id)}
          </Link>
        ))}
        <Link href="/admin/prospects?show=due" className={`chip ${filter === "due" ? "chip-on" : ""}`}>
          Follow-up due {due.length}
        </Link>
      </nav>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <section>
          {shown.length === 0 ? (
            <p className="text-mute">{all.length === 0 ? "No prospects yet. Add some on the right to start." : "Nothing in this list."}</p>
          ) : (
            <ul className="space-y-4">
              {shown.map((p) => (
                <ProspectCard key={p.id} p={p} />
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-6">
          <section className="card p-6">
            <h2 className="font-display text-2xl text-cream">Find businesses</h2>
            {finderReady() ? (
              <ActionForm action={findProspects} className="mt-4 space-y-3">
                <KindSelect id="find-kind" />
                <input name="area" className="field" placeholder="Area, such as Kilimani" aria-label="Area" />
                <Submit busy="Searching…">Find and add</Submit>
              </ActionForm>
            ) : (
              <p className="mt-2 text-sm text-mute">Not connected yet. With a Google Maps key, this searches an area for agencies or developers and adds their public name, phone and website here.</p>
            )}
          </section>

          <section className="card p-6">
            <h2 className="font-display text-2xl text-cream">Add one</h2>
            <ActionForm action={addProspectAction} className="mt-4 space-y-3">
              <KindSelect id="add-kind" />
              <input name="company" className="field" placeholder="Business name" aria-label="Business name" required />
              <input name="name" className="field" placeholder="Contact person (if known)" aria-label="Contact person" />
              <input name="phone" className="field" placeholder="WhatsApp number" aria-label="WhatsApp number" inputMode="tel" />
              <input name="area" className="field" placeholder="Area they work in" aria-label="Area" />
              <input name="notes" className="field" placeholder="Note, such as where you saw them" aria-label="Note" />
              <Submit className="btn-line" busy="Adding…">
                Add prospect
              </Submit>
            </ActionForm>
          </section>

          <section className="card p-6">
            <h2 className="font-display text-2xl text-cream">Paste a list</h2>
            <p className="mt-1 text-sm text-mute">One per line: Company, Phone, Area, Contact name, Notes. Only the company is required.</p>
            <ActionForm action={importProspects} className="mt-4 space-y-3">
              <KindSelect id="import-kind" />
              <textarea name="list" rows={6} className="field text-sm" placeholder={"Acme Homes, 0712 345 678, Kilimani, Jane\nSkyline Developers, 0722 000 111, Westlands"} aria-label="List of prospects" />
              <Submit className="btn-line" busy="Adding…">
                Add list
              </Submit>
            </ActionForm>
          </section>
        </aside>
      </div>
    </>
  );
}

function KindSelect({ id }: { id: string }) {
  return (
    <select id={id} name="kind" className="field [color-scheme:dark]" aria-label="Kind of business" defaultValue="agency">
      {PROSPECT_KINDS.map((k) => (
        <option key={k.id} value={k.id}>
          {k.label}
        </option>
      ))}
    </select>
  );
}

function ProspectCard({ p }: { p: Prospect }) {
  const kind = PROSPECT_KINDS.find((k) => k.id === p.kind)?.label ?? p.kind;
  const due = followUpDue(p);
  const canMessage = p.status === "new" || due;
  const hidden = <input type="hidden" name="id" value={p.id} />;
  return (
    <li className={`card p-5 ${p.status === "replied" || due ? "border-gold/70" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-tight text-cream">{p.company || p.name}</p>
          <p className="mt-1 text-sm text-mute">
            {[kind, p.name && p.company ? p.name : "", p.area, p.phone ? `+${p.phone}` : "no number"].filter(Boolean).join(" · ")}
          </p>
          {(p.notes || p.website) && (
            <p className="mt-1 text-sm text-mute">
              {p.notes}
              {p.notes && p.website ? " · " : ""}
              {p.website && (
                <a href={p.website.startsWith("http") ? p.website : `https://${p.website}`} target="_blank" rel="noopener noreferrer" className="text-gold hover:text-cream">
                  Website
                </a>
              )}
            </p>
          )}
        </div>
        <p className="shrink-0 text-xs text-mute">{p.contacted_at ? `Messaged ${ago(p.contacted_at)}${p.contacts > 1 ? `, ${p.contacts} times` : ""}` : `Added ${ago(p.created_at)}`}</p>
      </div>

      {canMessage && (
        <div className="mt-4">
          <ProspectMessage key={`${p.id}-${p.contacts}`} id={p.id} phone={p.phone} initial={nextMessage(p)} label={p.contacts === 0 ? "Send in WhatsApp" : "Send follow-up"} />
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-3 text-sm">
        {p.status !== "converted" && (
          <form action={convertProspect}>
            {hidden}
            <button type="submit" className="text-gold hover:text-cream">
              They are interested: make a lead
            </button>
          </form>
        )}
        {p.status === "messaged" && (
          <form action={prospectStatus}>
            {hidden}
            <input type="hidden" name="status" value="replied" />
            <button type="submit" className="text-gold hover:text-cream">
              They replied
            </button>
          </form>
        )}
        {p.status !== "closed" && p.status !== "converted" && (
          <form action={prospectStatus}>
            {hidden}
            <input type="hidden" name="status" value="closed" />
            <button type="submit" className="text-mute hover:text-cream">
              Not interested
            </button>
          </form>
        )}
        {p.status === "new" && (
          <form action={deleteProspect}>
            {hidden}
            <button type="submit" className="text-mute hover:text-cream">
              Remove
            </button>
          </form>
        )}
        {p.status === "converted" && p.lead_id && (
          <Link href={`/admin/leads/${p.lead_id}`} className="text-gold hover:text-cream">
            Open the lead
          </Link>
        )}
      </div>
    </li>
  );
}
