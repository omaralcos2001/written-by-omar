import type { Entry, Resume } from "@/lib/resume";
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
      <div>
        {entries.map((e, i) => (
          <article key={i}>
            <header>
              <h3>{e.url ? <a href={e.url} target="_blank" rel="noopener">{e.title || e.place}</a> : e.title || e.place}</h3>
              {e.dates && <p className="cv-dates">{e.dates}</p>}
            </header>
            {e.title && e.place && <p className="cv-place">{e.place}</p>}
            <Text text={e.text} />
            {e.tools && <p className="cv-tools">Built with {e.tools}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

export function ResumeView({ resume: r, back }: { resume: Resume; back: { href: string; label: string } }) {
  const contact = [
    r.location && <span key="where">{r.location}</span>,
    r.email && <a key="mail" href={`mailto:${r.email}`}>{r.email}</a>,
    r.phone && <a key="tel" href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>{r.phone}</a>,
    ...r.links.map((l) => (
      <a key={l.url} href={l.url} target="_blank" rel="me noopener">
        {l.label}
        <span className="cv-url"> {l.url.replace(/^https?:\/\/(www\.)?|\/$/g, "")}</span>
      </a>
    )),
  ].filter(Boolean);

  return (
    <div className="cv">
      <div className="cv-bar">
        <a href={back.href}>{back.label}</a>
        <PrintButton />
      </div>
      <main>
        <header className="cv-top">
          <h1>{r.name}</h1>
          {r.headline && <p className="cv-headline">{r.headline}</p>}
          {contact.length > 0 && <address>{contact}</address>}
        </header>
        {r.summary && (
          <section>
            <h2>Profile</h2>
            <div className="cv-summary"><Text text={r.summary} /></div>
          </section>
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
