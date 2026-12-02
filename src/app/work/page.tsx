import type { Metadata } from "next";
import QuoteBand from "@/components/QuoteBand";
import WorkGrid from "@/components/WorkGrid";

export const metadata: Metadata = {
  title: "Work",
  description: "Walk through virtual tours Luxuryboma has delivered for homes, showrooms and short-stays in Kenya.",
};

export default function WorkPage() {
  return (
    <>
      <section className="wrap pt-14 sm:pt-20">
        <p className="eyebrow">Work</p>
        <h1 className="display mt-5 text-5xl sm:text-6xl">Every project here is live. Walk through it.</h1>
        <p className="mt-5 max-w-2xl text-lg font-light text-cream/85">
          Tap any project to walk through it. Inside each one you can switch to the dollhouse view and the floor plan.
        </p>
        <div className="mt-10">
          <WorkGrid />
        </div>
      </section>
      <QuoteBand title="Want your property shown like this?" />
    </>
  );
}
