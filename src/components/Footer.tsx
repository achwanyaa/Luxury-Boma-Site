import Image from "next/image";
import Link from "next/link";
import { nav, site, whatsappLink } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-16 sm:mt-24 border-t border-line">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Image src="/brand/logo-full.png" alt={`${site.name}, ${site.tagline}`} width={744} height={573} className="h-28 w-auto" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-mute">{site.description}</p>
        </div>

        <div>
          <p className="eyebrow">Explore</p>
          <ul className="mt-4 space-y-2 text-sm">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-cream/85 hover:text-gold">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/quote" className="text-cream/85 hover:text-gold">
                Get a quote
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow">Contact</p>
          <ul className="mt-4 space-y-2 text-sm text-cream/85">
            <li>{site.city}</li>
            <li>
              <a href={whatsappLink("Hello Luxuryboma, I'd like to ask about your services.")} className="hover:text-gold" target="_blank" rel="noopener noreferrer">
                WhatsApp {site.whatsappDisplay}
              </a>
            </li>
            {site.email && (
              <li>
                <a href={`mailto:${site.email}`} className="hover:text-gold">
                  {site.email}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="wrap py-5 text-xs text-mute">© 2026 {site.name}. Staged and generated content is always labelled.</p>
      </div>
    </footer>
  );
}
