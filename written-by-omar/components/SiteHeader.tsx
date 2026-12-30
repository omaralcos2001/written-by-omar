"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/library", "Library"],
  ["/about", "About"],
] as const;

export function SiteHeader() {
  const path = usePathname();
  const home = path === "/";
  return (
    <header className={home ? "site-header on-cover" : "site-header"}>
      {/* The landing page already carries the name, very large. */}
      {!home && <Link href="/" className="wordmark">Written by Omar</Link>}
      <nav aria-label="Main">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  );
}
