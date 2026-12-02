import Link from "next/link";
import ProjectCard from "@/components/ProjectCard";
import TourFrame from "@/components/TourFrame";
import { alternatives, benefits, costs, nextSteps, problems, projects } from "@/lib/content";
import { site } from "@/lib/site";

// The page is written for someone who has never heard of us and has other options.
// It runs in this order: the result, their problem, what waiting costs, why this
// approach, proof, and exactly what happens next.
export default function Home() {
  // The tour shown at the top of the home page. Change the slug to feature another project.
  const hero = projects.find((p) => p.slug === "onlyou-elgeyo") ?? projects[0];
  const featured = projects.filter((p) => p.featured);
  const showrooms = projects.filter((p) => p.client === "Al Husnain Motors" && p.place !== "Vehicle interior");

  return (
    <>
      <section className="wrap grid items-center gap-8 pt-9 sm:gap-10 sm:pt-20 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="eyebrow">{site.tagline} · Kenya</p>
          <h1 className="display mt-4 text-[2.6rem] leading-[1.05] sm:mt-5 sm:text-6xl lg:text-7xl">{site.line}</h1>
          <p className="mt-5 max-w-lg text-base font-light leading-relaxed text-cream/85 sm:mt-6 sm:text-lg">
            Buyers and tenants walk through it on their phone, from Nairobi or from abroad. The people who then ask for a viewing have already seen every room, and they come ready to decide.
          </p>
          {/* On phones these two actions live in the bar at the bottom of the screen. */}
          <div className="mt-8 hidden flex-wrap gap-3 md:flex">
            <Link href="/quote" className="btn-gold">
              Get a quote
            </Link>
            <a href="#proof" className="btn-line">
              Walk through our work
            </a>
          </div>
          <p className="mt-6 text-sm text-mute">Homes, apartments, godowns, offices, showrooms and short-stays.</p>
        </div>
        <div>
          <TourFrame url={hero.tourUrl} title={hero.title} image={hero.image} priority />
          <p className="mt-3 text-sm text-mute">
            This is what your buyer receives. {hero.title}, {hero.place}. Tap to walk through.
          </p>
        </div>
      </section>

      <section className="wrap mt-20 sm:mt-28">
        <p className="eyebrow">The problem</p>
        <h2 className="display mt-4 max-w-3xl text-4xl sm:text-5xl">Good property sits empty because people cannot see it properly.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {problems.map((p) => (
            <div key={p.who} className="card p-6 sm:p-7">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold">{p.who}</p>
              <h3 className="mt-4 font-display text-2xl leading-tight text-cream">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-mute">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap mt-20 sm:mt-28">
        <p className="eyebrow">What waiting costs</p>
        <h2 className="display mt-4 max-w-3xl text-4xl sm:text-5xl">Doing nothing is not free.</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {costs.map((c) => (
            <li key={c.kind} className="border-t border-gold/50 pt-5">
              <p className="font-display text-xl text-gold">{c.kind}</p>
              <h3 className="mt-2 font-display text-2xl leading-tight text-cream sm:text-3xl">{c.title}</h3>
              <p className="mt-3 leading-relaxed text-mute">{c.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap mt-20 sm:mt-28">
        <p className="eyebrow">A different way to show it</p>
        <h2 className="display mt-4 max-w-3xl text-4xl sm:text-5xl">We visit once. After that, anyone can walk through it.</h2>
        <p className="mt-5 max-w-2xl leading-relaxed text-mute">
          We capture every room in 360° on a single visit. From that one capture we build the tour, the floor plans, the staged rooms and the film, so you deal with one studio and one visit, not four suppliers.
        </p>

        <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
          {alternatives.map((a) => (
            <div key={a.name} className="bg-panel p-5 sm:p-6">
              <h3 className="font-display text-xl text-cream">{a.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{a.text}</p>
            </div>
          ))}
          <div className="bg-gold/10 p-5 sm:p-6">
            <h3 className="font-display text-xl text-gold">A walkable capture</h3>
            <p className="mt-2 text-sm leading-relaxed text-cream/90">The viewer goes where they want, for as long as they want, with the plan beside them. Nothing is hidden, which is why they trust it.</p>
          </div>
        </div>

        <h3 className="mt-14 font-display text-3xl text-cream">What that does for you</h3>
        <ul className="mt-6 grid gap-x-10 gap-y-7 md:grid-cols-2">
          {benefits.map((b) => (
            <li key={b.title} className="border-t border-line pt-4">
              <h4 className="font-display text-2xl leading-tight text-cream">
                {b.title}
                {b.isNew && <span className="ml-3 rounded-full border border-gold/50 px-2.5 py-0.5 align-middle font-sans text-[0.65rem] font-medium uppercase tracking-[0.18em] text-gold">New</span>}
              </h4>
              <p className="mt-2 leading-relaxed text-mute">{b.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-mute">
          What you receive depends on the package.{" "}
          <Link href="/packages" className="text-gold hover:text-cream">
            Compare packages
          </Link>
        </p>
      </section>

      <section id="proof" className="wrap mt-20 scroll-mt-24 sm:mt-28">
        <p className="eyebrow">Do not take our word for it</p>
        <h2 className="display mt-4 max-w-3xl text-4xl sm:text-5xl">Walk through work we have already delivered.</h2>
        <p className="mt-5 max-w-2xl leading-relaxed text-mute">These are live tours, not screenshots. Open any of them on your phone and judge the quality for yourself.</p>
        <div className="mt-10 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            // The hero tour sits at the top of the page on a phone, so it is not repeated there.
            <div key={p.slug} className={p.slug === hero.slug ? "hidden md:block" : undefined}>
              <ProjectCard project={p} />
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <div className="card p-7 sm:p-9">
            <p className="eyebrow">Trusted across three cities</p>
            <h3 className="mt-4 font-display text-3xl leading-tight text-cream">Al Husnain Motors had us capture every showroom they run.</h3>
            <p className="mt-3 leading-relaxed text-mute">A luxury car dealer whose customers expect to see everything before they travel. We captured their showrooms in Nairobi, Mombasa and Kisumu, and the interiors of individual vehicles.</p>
            <ul className="mt-5 space-y-2 text-sm">
              {showrooms.map((p) => (
                <li key={p.slug} className="flex justify-between gap-4 border-t border-line pt-2">
                  <span className="text-cream">{p.title}</span>
                  <a href={p.tourUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-gold hover:text-cream">
                    Open tour
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-7 sm:p-9">
            <p className="eyebrow">How we protect you</p>
            <ul className="mt-4 space-y-4 text-sm leading-relaxed text-mute">
              <li>
                <span className="text-cream">You approve everything.</span> Nothing goes live until you have seen it.
              </li>
              <li>
                <span className="text-cream">Nothing is faked.</span> Staged rooms are labelled and the building itself is never altered.
              </li>
              <li>
                <span className="text-cream">You know the cost first.</span> A written quote before any visit, with half paid before the shoot and half before delivery.
              </li>
            </ul>
            <Link href="/work" className="btn-line mt-7">
              See all work
            </Link>
          </div>
        </div>
      </section>

      <section className="wrap mt-20 sm:mt-28">
        <p className="eyebrow">What happens next</p>
        <h2 className="display mt-4 max-w-3xl text-4xl sm:text-5xl">Four steps, and the first takes two minutes.</h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {nextSteps.map((s, i) => (
            <li key={s.title} className="border-t border-gold/50 pt-5">
              <p className="font-display text-xl text-gold">0{i + 1}</p>
              <h3 className="mt-2 font-display text-2xl leading-tight text-cream">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="card mt-12 flex flex-col items-start gap-6 p-8 sm:p-12 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="display text-4xl sm:text-5xl">Start with the property you most need to move.</h2>
            <p className="mt-3 max-w-xl text-mute">Answer five short questions. Your quote arrives on WhatsApp, and nothing is booked until you say so.</p>
          </div>
          <Link href="/quote" className="btn-gold shrink-0">
            Get a quote
          </Link>
        </div>
      </section>
    </>
  );
}
