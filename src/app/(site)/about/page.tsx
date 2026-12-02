import type { Metadata } from "next";
import QuoteBand from "@/components/QuoteBand";
import { projects, steps } from "@/lib/content";

export const metadata: Metadata = {
  title: "About",
  description: "Luxuryboma is a Nairobi studio producing virtual tours, floor plans, staging, 3D models and film for property.",
};

export default function AboutPage() {
  return (
    <>
      <section className="wrap pt-14 sm:pt-20">
        <p className="eyebrow">About</p>
        <h1 className="display mt-5 max-w-4xl text-5xl sm:text-6xl">A property should be understood before anyone drives to see it.</h1>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-5 text-lg font-light leading-relaxed text-cream/85">
            <p>
              Luxuryboma is a real estate media studio based in Nairobi. We work with developers, agents, landlords and commercial owners who need a property to be seen properly online.
            </p>
            <p>
              Photos flatten a space. We capture it in full, so a buyer can walk the rooms, read the plan, see the empty unit furnished, and decide whether a viewing is worth their time. The same capture gives architects and designers a model they can work from.
            </p>
            <p>The studio previously operated as Achwanya Digital Media, and the tours on this site were delivered under that name.</p>
          </div>
          <dl className="card grid grid-cols-2 gap-6 self-start p-8">
            <div>
              <dt className="text-sm text-mute">Tours delivered</dt>
              <dd className="font-display text-5xl text-gold">{projects.length}</dd>
            </div>
            <div>
              <dt className="text-sm text-mute">Towns covered</dt>
              <dd className="font-display text-5xl text-gold">3</dd>
            </div>
            <div className="col-span-2 border-t border-line pt-5 text-sm text-mute">Nairobi, Mombasa and Kisumu, for homes, showrooms and short-stays.</div>
          </dl>
        </div>
      </section>

      <section className="wrap mt-16 sm:mt-24">
        <p className="eyebrow">A shoot day</p>
        <h2 className="display mt-4 text-4xl sm:text-5xl">What to expect.</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="border-t border-gold/50 pt-5">
              <p className="font-display text-xl text-gold">0{i + 1}</p>
              <h3 className="mt-2 font-display text-3xl text-cream">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-mute">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <QuoteBand />
    </>
  );
}
