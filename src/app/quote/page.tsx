import type { Metadata } from "next";
import { Suspense } from "react";
import QuoteForm from "@/components/QuoteForm";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Get a quote",
  description: "Tell Luxuryboma about your property in five short questions and continue the conversation on WhatsApp.",
};

export default function QuotePage() {
  return (
    <section className="wrap grid gap-12 pt-14 sm:pt-20 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <p className="eyebrow">Get a quote</p>
        <h1 className="display mt-5 text-5xl sm:text-6xl">Tell us about the property.</h1>
        <p className="mt-5 text-lg font-light leading-relaxed text-cream/85">
          Five short questions. Your answers open as a WhatsApp message to us, and we reply there with a quote for your project.
        </p>
        <p className="mt-8 text-sm text-mute">Prefer to message directly? WhatsApp {site.whatsappDisplay}.</p>
      </div>
      <Suspense fallback={<p className="text-mute">Loading the form…</p>}>
        <QuoteForm />
      </Suspense>
    </section>
  );
}
