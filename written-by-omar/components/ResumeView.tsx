import { facebookUrl, type Entry, type Resume } from "@/lib/resume";
import { PrintButton } from "./PrintButton";

/** One line reads as a paragraph. Several lines become a list. */
function Text({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean);
  if (lines.length === 0) return null;
  if (lines.length === 1) return <p>{lines[0]}</p>;
  return <ul>{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>;
}

function Entries({ title, entries }: { title: string; entries: Entry[] }) {
  if (entries.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <div className="cv-entries">
        {entries.map((e, i) => {
          const tools = e.tools.split(",").map((t) => t.trim()).filter(Boolean);
          return (
            <article key={i}>
              <div>
                <h3>{e.url ? <a href={e.url} target="_blank" rel="noopener">{e.title || e.place}</a> : e.title || e.place}</h3>
                {e.title && e.place && <p className="cv-place">{e.place}</p>}
                {e.dates && <p className="cv-dates">{e.dates}</p>}
              </div>
              <div className="cv-body">
                <Text text={e.text} />
                {tools.length > 0 && (
                  <ul className="cv-tools" aria-label="Tools used">{tools.map((t) => <li key={t}>{t}</li>)}</ul>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?|\/$/g, "");

export function ResumeView({ resume: r, back }: { resume: Resume; back: { href: string; label: string } }) {
  const facebook = facebookUrl(r.facebook);
  const contact: { label: string; value: string; href?: string; web?: boolean }[] = [
    { label: "Address", value: r.address },
    { label: "Phone", value: r.phone, href: `tel:${r.phone.replace(/[^\d+]/g, "")}` },
    { label: "Email", value: r.email, href: `mailto:${r.email}` },
    { label: "Facebook", value: facebook ? bare(facebook) : "", href: facebook ?? "", web: true },
    ...r.links.map((l) => ({ label: l.label, value: bare(l.url), href: l.url, web: true })),
  ].filter((c) => c.value);

  return (
    <div className="cv">
      <header className="cv-top">
        <div className="cv-bar">
          <a href={back.href}>{back.label}</a>
          <PrintButton />
        </div>
        <h1>{r.name}</h1>
        {r.headline && <p className="cv-headline">{r.headline}</p>}
        {contact.length > 0 && (
          <address>
            {contact.map((c) => (
              <div key={c.label + c.value}>
                <span>{c.label}</span>
                {c.href ? (
                  <a href={c.href} {...(c.web && { target: "_blank", rel: "me noopener" })}>{c.value}</a>
                ) : (
                  c.value
                )}
              </div>
            ))}
          </address>
        )}
      </header>
      <main>
        {r.summary && (
          <section aria-label="Profile" className="cv-summary"><Text text={r.summary} /></section>
        )}
        <Entries title="Experience" entries={r.experience} />
        <Entries title="Selected work" entries={r.work} />
        {r.skills.length > 0 && (
          <section>
            <h2>Skills</h2>
            <dl>
              {r.skills.map((s, i) => (
                <div key={i}>{s.name && <dt>{s.name}</dt>}<dd>{s.items}</dd></div>
              ))}
            </dl>
          </section>
        )}
        <Entries title="Education" entries={r.education} />
      </main>
    </div>
  );
}
