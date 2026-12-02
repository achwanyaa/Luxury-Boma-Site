import Link from "next/link";
import { Suspense } from "react";
import { ago } from "@/lib/format";
import { requireAdmin } from "@/lib/server/auth";
import { packageName } from "@/lib/server/decide";
import { listLeads, STATUSES, type Lead } from "@/lib/server/leads";
import { propertyLine } from "@/lib/server/wording";

export default function LeadsPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Pipeline</p>
          <h1 className="display mt-2 text-4xl sm:text-5xl">Leads</h1>
        </div>
        <Link href="/admin/new" className="btn-gold">
          Add a lead
        </Link>
      </div>
      <Suspense fallback={<p className="mt-10 text-mute">Loading leads…</p>}>
        <Leads searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Leads({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await requireAdmin();
  const { status } = await searchParams;
  const all = await listLeads();
  const filter = STATUSES.find((s) => s.id === status)?.id;
  const open = all.filter((l) => l.status !== "lost" && l.status !== "delivered");
  const shown = filter ? all.filter((l) => l.status === filter) : open;
  const needs = shown.filter((l) => l.needs_you);
  const rest = shown.filter((l) => !l.needs_you);
  const count = (id: string) => all.filter((l) => l.status === id).length;

  return (
    <>
      <nav className="mt-7 flex flex-wrap gap-2" aria-label="Filter by stage">
        <Link href="/admin" className={`chip ${!filter ? "chip-on" : ""}`}>
          Open {open.length}
        </Link>
        {STATUSES.map((s) => (
          <Link key={s.id} href={`/admin?status=${s.id}`} className={`chip ${filter === s.id ? "chip-on" : ""}`}>
            {s.label} {count(s.id)}
          </Link>
        ))}
      </nav>

      {needs.length > 0 && (
        <section className="mt-9">
          <h2 className="eyebrow">Needs you · {needs.length}</h2>
          <ul className="mt-4 grid gap-3 lg:grid-cols-2">
            {needs.map((l) => (
              <LeadCard key={l.id} lead={l} />
            ))}
          </ul>
        </section>
      )}

      <section className="mt-9">
        <h2 className="eyebrow">{needs.length > 0 ? "Handled automatically" : "Leads"} · {rest.length}</h2>
        {rest.length === 0 ? (
          <p className="mt-4 text-mute">{all.length === 0 ? "No leads yet. Enquiries from the website and WhatsApp appear here on their own." : "Nothing here."}</p>
        ) : (
          <ul className="mt-4 grid gap-3 lg:grid-cols-2">
            {rest.map((l) => (
              <LeadCard key={l.id} lead={l} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function LeadCard({ lead }: { lead: Lead }) {
  const stage = STATUSES.find((s) => s.id === lead.status)?.label ?? lead.status;
  const contacted = Boolean(lead.last_outbound_at);
  return (
    <li>
      <Link href={`/admin/leads/${lead.id}`} className={`card block p-5 transition-colors hover:border-gold/60 ${lead.needs_you ? "border-gold/70" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-2xl leading-tight text-cream">{lead.name || `+${lead.phone}` || lead.ref}</p>
            <p className="mt-1 truncate text-sm text-mute">{propertyLine(lead) || "No property details yet"}</p>
          </div>
          <span className="shrink-0 rounded-full border border-gold/50 px-3 py-1 text-xs text-gold">{stage}</span>
        </div>
        {lead.needs_you && <p className="mt-3 text-sm text-cream">{lead.needs_reason}</p>}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute">
          <span>{ago(lead.created_at)}</span>
          <span>{contacted ? `Contacted ${ago(lead.last_outbound_at)}` : "Not contacted"}</span>
          {lead.package && <span>{packageName(lead.package)}</span>}
          {lead.booked_for && <span>Shoot {lead.booked_for}</span>}
          {!lead.phone && <span className="text-gold">Not on WhatsApp yet</span>}
        </p>
      </Link>
    </li>
  );
}
