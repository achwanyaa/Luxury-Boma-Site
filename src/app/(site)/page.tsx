import Link from "next/link";
import DeliverableIcon from "@/components/DeliverableIcon";
import ProjectCard from "@/components/ProjectCard";
import QuoteBand from "@/components/QuoteBand";
import TourFrame from "@/components/TourFrame";
import { deliverables, projects, steps } from "@/lib/content";
import { site } from "@/lib/site";

export default function Home() {
  // The tour shown at the top of the home page. Change the slug to feature another project.
  const hero = projects.find((p) => p.slug === "onlyou-elgeyo") ?? projects[0];
  const featured = projects.filter((p) => p.featured);
  const others = [projects.find((p) => p.sector === "showroom" && !p.featured), projects.find((p) => p.sector === "hospitality")].filter((p) => p !== undefined);

  return (
    <>
      <section className="wrap grid items-center gap-8 pt-9 sm:gap-10 sm:pt-20 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="eyebrow">{site.tagline} · Nairobi</p>
          <h1 className="display mt-4 text-[2.6rem] leading-[1.05] sm:mt-5 sm:text-6xl lg:text-7xl">{site.line}</h1>
          <p className="mt-5 max-w-lg text-base font-light leading-relaxed text-cream/85 sm:mt-6 sm:text-lg">
            We capture a property once and turn it into everything a buyer needs to see: a walkable tour, floor plans, staged rooms and a 3D model.
          </p>
          {/* On phones these two actions live in the bar at the bottom of the screen. */}
          <div className="mt-8 hidden flex-wrap gap-3 md:flex">
            <Link href="/quote" className="btn-gold">
              Get a quote
            </Link>
            <Link href="/work" className="btn-line">
              See the work
            </Link>
          </div>
        </div>
        <div>
          <TourFrame url={hero.tourUrl} title={hero.title} image={hero.image} priority />
          <p className="mt-3 text-sm text-mute">
            {hero.title}, {hero.place}. Tap to walk through.
          </p>
        </div>
      </section>

      <section className="wrap mt-20 sm:mt-28">
        <p className="eyebrow">What you receive</p>
        <h2 className="display mt-4 text-4xl sm:text-5xl">One visit. Six deliverables.</h2>
        <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line grid-cols-2 lg:grid-cols-3">
          {deliverables.map((d) => (
            <div key={d.id} className="bg-panel p-5 sm:p-7">
              <DeliverableIcon id={d.id} />
              <h3 className="mt-4 font-display text-xl leading-tight text-cream sm:mt-5 sm:text-2xl">{d.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{d.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-mute">
          Which of these you receive depends on the package and any add-ons.<Link href="/packages" className="text-gold hover:text-cream">Compare packages</Link>
        </p>
      </section>

      <section className="wrap mt-20 sm:mt-28">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Selected work</p>
            <h2 className="display mt-4 text-4xl sm:text-5xl">Walk through real projects.</h2>
          </div>
          <Link href="/work" className="hidden shrink-0 text-sm text-gold hover:text-cream sm:block">
            All work
          </Link>
        </div>
        <div className="mt-10 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            // The hero tour sits just above on a phone, so it is not repeated there.
            <div key={p.slug} className={p.slug === hero.slug ? "hidden md:block" : undefined}>
              <ProjectCard project={p} />
            </div>
          ))}
        </div>
      </section>

      <section className="wrap mt-20 sm:mt-28 grid gap-10 lg:grid-cols-2">
        <div className="card p-8 sm:p-10">
          <p className="eyebrow">New</p>
          <h2 className="display mt-4 text-4xl">Film and social, managed monthly.</h2>
          <p className="mt-4 leading-relaxed text-mute">
            A property film each month with short cutdowns, your channels planned and posted, ad campaigns managed, and every enquiry captured.
          </p>
          <Link href="/packages#film" className="btn-line mt-7">
            See what&apos;s included
          </Link>
        </div>
        <div className="card p-8 sm:p-10">
          <p className="eyebrow">Other spaces</p>
          <h2 className="display mt-4 text-4xl">Showrooms and short-stays.</h2>
          <p className="mt-4 leading-relaxed text-mute">The same capture works wherever people need to see a space before they visit.</p>
          <ul className="mt-5 space-y-2 text-sm">
            {others.map((p) => (
              <li key={p.slug} className="flex justify-between gap-4 border-t border-line pt-2">
                <span className="text-cream">
                  {p.client}, {p.title.toLowerCase()}
                </span>
                <a href={p.tourUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-gold hover:text-cream">
                  Open tour
                </a>
              </li>
            ))}
          </ul>
          <Link href="/work" className="btn-line mt-7">
            See all work
          </Link>
        </div>
      </section>

      <section className="wrap mt-20 sm:mt-28">
        <p className="eyebrow">How it works</p>
        <h2 className="display mt-4 text-4xl sm:text-5xl">Three steps, one visit.</h2>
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
