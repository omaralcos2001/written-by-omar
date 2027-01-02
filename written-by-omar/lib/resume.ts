// Shared by the public page, the editor and the save action.
export type Entry = { title: string; place: string; dates: string; text: string; tools: string; url: string };
export type Skill = { name: string; items: string };
export type Link = { label: string; url: string };

export type Resume = {
  name: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  summary: string;
  links: Link[];
  work: Entry[];
  skills: Skill[];
  experience: Entry[];
  education: Entry[];
};

export const emptyEntry: Entry = { title: "", place: "", dates: "", text: "", tools: "", url: "" };

const isWeb = (url: string) => /^https?:\/\/[^\s.]+\.\S+$/i.test(url);

/** Turns whatever is stored or submitted into a complete, safe resume. */
export function readResume(raw: unknown): Resume {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown, max = 200) =>
    typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim().slice(0, max) : "";
  const list = <T,>(v: unknown, read: (item: Record<string, unknown>) => T, keep: (item: T) => boolean) =>
    (Array.isArray(v) ? v : [])
      .slice(0, 40)
      .map((i) => read((i && typeof i === "object" ? i : {}) as Record<string, unknown>))
      .filter(keep);
  const entries = (v: unknown) =>
    list<Entry>(
      v,
      (i) => ({
        title: str(i.title),
        place: str(i.place),
        dates: str(i.dates, 60),
        text: str(i.text, 3000),
        tools: str(i.tools, 300),
        url: isWeb(str(i.url, 500)) ? str(i.url, 500) : "",
      }),
      (e) => Boolean(e.title || e.place || e.text),
    );
  return {
    name: str(o.name, 100),
    headline: str(o.headline, 140),
    location: str(o.location, 100),
    email: str(o.email, 200),
    phone: str(o.phone, 40),
    summary: str(o.summary, 2000),
    links: list<Link>(
      o.links,
      (i) => ({ label: str(i.label, 40), url: str(i.url, 500) }),
      (l) => Boolean(l.label) && isWeb(l.url),
    ),
    work: entries(o.work),
    skills: list<Skill>(
      o.skills,
      (i) => ({ name: str(i.name, 60), items: str(i.items, 500) }),
      (s) => Boolean(s.items),
    ),
    experience: entries(o.experience),
    education: entries(o.education),
  };
}

/** Problems worth stopping a save for, in the order they appear on the form. */
export function resumeProblem(raw: { links?: Link[]; work?: Entry[]; email?: string }): string | null {
  if (raw.email?.trim() && !/^\S+@\S+\.\S+$/.test(raw.email.trim())) return "That email address doesn't look right.";
  for (const l of raw.links ?? []) {
    if ((l.label.trim() || l.url.trim()) && (!l.label.trim() || !isWeb(l.url.trim()))) {
      return "Each link needs a name and a full address starting with https://";
    }
  }
  for (const w of raw.work ?? []) {
    if (w.url.trim() && !isWeb(w.url.trim())) return `The link for “${w.title}” should start with https://`;
  }
  return null;
}
