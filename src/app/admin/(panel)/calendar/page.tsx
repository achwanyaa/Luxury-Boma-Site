import Link from "next/link";
import { Suspense } from "react";
import { nairobiToday, niceDate } from "@/lib/format";
import { requireAdmin } from "@/lib/server/auth";
import { calendarReady, upcomingEvents } from "@/lib/server/calendar";
import { packageName } from "@/lib/server/decide";
import { listLeads } from "@/lib/server/leads";

export default function CalendarPage() {
  return (
    <>
      <p className="eyebrow">Schedule</p>
      <h1 className="display mt-2 text-4xl sm:text-5xl">Calendar</h1>
      <Suspense fallback={<p className="mt-10 text-mute">Loading the calendar…</p>}>
        <Schedule />
      </Suspense>
    </>
  );
}

type Row = { date: string; title: string; detail: string; kind: "booked" | "asked" | "other"; href?: string };

async function Schedule() {
  await requireAdmin();
  const [leads, events] = await Promise.all([listLeads(), upcomingEvents()]);
  const today = nairobiToday();
  const rows: Row[] = [];
  const onCalendar = new Set<string>();
  for (const l of leads) {
    if (l.status === "lost" || l.status === "delivered") continue;
    const title = l.name || l.ref;
    const detail = [packageName(l.package), l.location].filter(Boolean).join(" · ");
    if (l.booked_for && l.booked_for >= today) {
      rows.push({ date: l.booked_for, title, detail, kind: "booked", href: `/admin/leads/${l.id}` });
      if (l.calendar_event_id) onCalendar.add(l.calendar_event_id);
    } else if (!l.booked_for && l.shoot_date && l.shoot_date >= today) {
      rows.push({ date: l.shoot_date, title, detail, kind: "asked", href: `/admin/leads/${l.id}` });
    }
  }
  for (const e of events) if (e.date && !onCalendar.has(e.id)) rows.push({ date: e.date, title: e.title, detail: "From your Google Calendar", kind: "other" });
  rows.sort((a, b) => a.date.localeCompare(b.date));
  const days = [...new Set(rows.map((r) => r.date))];
  const label = { booked: "Booked shoot", asked: "Date the client asked for", other: "Other" };

  return (
    <>
      {!calendarReady() && (
        <p className="mt-5 max-w-2xl text-sm text-mute">
          Google Calendar is not connected yet, so this shows shoots from the pipeline only. Each lead has an “Add to Google Calendar” link in the meantime.
        </p>
      )}
      {days.length === 0 && <p className="mt-10 text-mute">Nothing coming up.</p>}
      <ol className="mt-8 space-y-6">
        {days.map((day) => (
          <li key={day} className="grid gap-3 border-t border-gold/50 pt-4 sm:grid-cols-[13rem_1fr]">
            <p className="font-display text-2xl text-cream">{niceDate(day)}</p>
            <ul className="space-y-2">
              {rows
                .filter((r) => r.date === day)
                .map((r, i) => (
                  <li key={i} className={`card flex flex-wrap items-center justify-between gap-3 p-4 ${r.kind === "booked" ? "border-gold/70" : ""}`}>
                    <div>
                      <p className="text-cream">{r.href ? <Link href={r.href} className="hover:text-gold">{r.title}</Link> : r.title}</p>
                      <p className="text-sm text-mute">{r.detail}</p>
                    </div>
                    <span className={`text-xs ${r.kind === "booked" ? "text-gold" : "text-mute"}`}>{label[r.kind]}</span>
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ol>
    </>
  );
}
