"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { whatsappLink } from "@/lib/site";

// Phone-only bar that keeps the two main actions under the thumb on every page.
export default function MobileBar() {
  const path = usePathname();
  if (path.startsWith("/quote")) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/95 backdrop-blur md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="wrap flex gap-3 py-3">
        <a
          href={whatsappLink("Hello Luxuryboma, I'd like to ask about your services.")}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-line flex-1 justify-center"
        >
          WhatsApp
        </a>
        <Link href="/quote" className="btn-gold flex-1 justify-center">
          Get a quote
        </Link>
      </div>
    </div>
  );
}
