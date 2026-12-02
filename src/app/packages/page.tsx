import type { Metadata } from "next";
import Link from "next/link";
import QuoteBand from "@/components/QuoteBand";
import { addOns, packages, terms } from "@/lib/content";

export const metadata: Metadata = {
  title: "Packages",
  description: "Four ways to work with Luxuryboma: Tour, Listing, Digital twin, and monthly Film and social. Every project is quoted on enquiry.",
};

export default function PackagesPage() {
  return (
    <>
      <section className="wrap pt-14 sm:pt-20">
        <p className="eyebrow">Packages</p>
        <h1 className="display mt-5 text-5xl sm:text-6xl">Four ways to work with us.</h1>
        <p className="mt-5 max-w-2xl text-lg font-light text-cream/85">
          Three one-off packages build on each other, and one monthly service keeps your properties in front of buyers. Every project is quoted on enquiry, based on the property.
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {packages.map((p) => (
            <article key={p.id} id={p.id} className="card flex scroll-mt-16 sm:mt-24 flex-col p-8">
              <div className="flex items-center justify-between gap-4">
                <p className="eyebrow">{p.kind}</p>
                {p.isNew && <span className="rounded-full border border-gold/50 px-3 py-1 text-xs text-gold">New</span>}
              </div>
              <h2 className="display mt-4 text-4xl">{p.name}</h2>
              <p className="mt-2 text-lg font-light text-cream/85">{p.summary}</p>
              <ul className="mt-6 space-y-3 border-t border-line pt-6 text-sm">
                {p.includes.map((line) => (
                  <li key={line} className="flex gap-3 text-cream">
                    <svg width="16" height="16" viewBox="0 0 16 16" className="mt-0.5 shrink-0 text-gold" aria-hidden="true">
                      <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm text-mute">Best for: {p.bestFor}</p>
              <div className="mt-auto pt-7">
                <Link href={`/quote?package=${p.id}`} className="btn-gold">
                  Get a quote
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap mt-16 sm:mt-24">
        <p className="eyebrow">Add-ons</p>
        <h2 className="display mt-4 text-4xl sm:text-5xl">For properties that need more.</h2>
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {addOns.map((a) => (
            <div key={a.id} className="border-t border-gold/50 pt-5">
              <h3 className="font-display text-2xl text-cream">{a.name}</h3>
              <p className="mt-2 leading-relaxed text-mute">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap mt-16 sm:mt-24">
        <p className="eyebrow">How we work</p>
        <h2 className="display mt-4 text-4xl sm:text-5xl">The terms, in plain words.</h2>
        <dl className="mt-10 grid gap-x-10 gap-y-7 sm:grid-cols-2">
          {terms.map((t) => (
            <div key={t.title}>
              <dt className="font-medium text-cream">{t.title}</dt>
              <dd className="mt-1 leading-relaxed text-mute">{t.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <QuoteBand />
    </>
  );
}
