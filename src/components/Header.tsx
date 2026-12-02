"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { nav, site } from "@/lib/site";

export default function Header() {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <Image src="/brand/logo-mark.png" alt="" width={469} height={374} className="h-9 w-auto" priority />
          <Image src="/brand/logo-wordmark.png" alt={site.name} width={744} height={79} className="h-[15px] w-auto sm:h-[17px]" priority />
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`text-sm tracking-wide transition-colors hover:text-gold ${path.startsWith(n.href) ? "text-gold" : "text-cream/85"}`}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/quote" className="btn-gold-sm">
            Get a quote
          </Link>
        </nav>

        <button
          type="button"
          className="rounded-full border border-line px-4 py-2 text-sm text-cream md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" className="wrap flex flex-col gap-1 border-t border-line py-4 md:hidden" aria-label="Main">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="py-2 text-lg text-cream" onClick={() => setOpen(false)}>
              {n.label}
            </Link>
          ))}
          <Link href="/quote" className="btn-gold mt-3" onClick={() => setOpen(false)}>
            Get a quote
          </Link>
        </nav>
      )}
    </header>
  );
}
