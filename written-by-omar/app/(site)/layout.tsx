import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { getResume, getSettings } from "@/lib/public-data";

// Applies the visitor's chosen cover colour before the first paint.
const savedCloth = `try{var c=localStorage.getItem("cloth");if(c)document.documentElement.dataset.cloth=c}catch(e){}`;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, resume] = await Promise.all([getSettings(), getResume()]);
  const copyright = `© ${new Date().getFullYear()} Omar. All rights reserved.`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: savedCloth }} />
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">{children}</main>
      <footer className="site-footer">
        <p>{resume ? <Link href="/resume" className="lowkey" prefetch={false}>{copyright}</Link> : copyright}</p>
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
