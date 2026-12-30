import Link from "next/link";
import { getSettings } from "@/lib/public-data";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="site-header">
        <Link href="/" className="wordmark">Written by Omar</Link>
        <nav aria-label="Main">
          <Link href="/library">Library</Link>
          <Link href="/#about">About</Link>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <p>© {new Date().getFullYear()} Omar. All rights reserved.</p>
        <ul>
          {settings.links.map((l) => (
            <li key={l.url}><a href={l.url} rel="me noopener" target="_blank">{l.label}</a></li>
          ))}
          {settings.email && <li><a href={`mailto:${settings.email}`}>Email</a></li>}
        </ul>
      </footer>
    </>
  );
}
