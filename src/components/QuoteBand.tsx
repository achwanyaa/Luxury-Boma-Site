import Link from "next/link";

export default function QuoteBand({ title = "Tell us about the property.", text = "Answer five short questions and the conversation continues on WhatsApp, with a quote for your project." }: { title?: string; text?: string }) {
  return (
    <section className="wrap mt-16 sm:mt-24">
      <div className="card flex flex-col items-start gap-6 p-8 sm:p-12 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="display text-4xl sm:text-5xl">{title}</h2>
          <p className="mt-3 max-w-xl text-mute">{text}</p>
        </div>
        <Link href="/quote" className="btn-gold shrink-0">
          Get a quote
        </Link>
      </div>
    </section>
  );
}
