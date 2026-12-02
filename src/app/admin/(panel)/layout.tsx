import Image from "next/image";
import Link from "next/link";
import { logout } from "../actions";

const links = [
  { href: "/admin", label: "Leads" },
  { href: "/admin/prospects", label: "Prospects" },
  { href: "/admin/calendar", label: "Calendar" },
  { href: "/admin/settings", label: "Settings" },
];

// The signed-in check lives in each page and action, next to the data it protects.
export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-ink/95 backdrop-blur">
        <div className="wrap flex h-14 items-center justify-between gap-4">
          <Link href="/admin" className="flex items-center gap-2">
            <Image src="/brand/logo-mark.png" alt="" width={469} height={374} className="h-7 w-auto" />
            <span className="eyebrow hidden sm:inline">Admin</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm sm:gap-6">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="text-cream hover:text-gold">
                {l.label}
              </Link>
            ))}
            <form action={logout}>
              <button type="submit" className="text-mute hover:text-cream">
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="wrap flex-1 pb-20 pt-8">{children}</main>
    </>
  );
}
