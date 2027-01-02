"use client";
import { useEffect, useState } from "react";
import { saveResume, type FormState } from "@/app/admin/actions";
import { emptyEntry, type Entry, type Resume } from "@/lib/resume";
import { FormMessage } from "./PasswordForm";

type Field = { key: string; label: string; hint?: string; rows?: number };

const WORK: Field[] = [
  { key: "title", label: "Project" },
  { key: "text", label: "What you did", hint: "Put each point on its own line.", rows: 4 },
  { key: "tools", label: "Tools", hint: "Separate them with commas." },
  { key: "url", label: "Link (optional)" },
];
const JOB: Field[] = [
  { key: "title", label: "Job title" },
  { key: "place", label: "Company" },
  { key: "dates", label: "Dates", hint: "For example, March 2024 to present" },
  { key: "text", label: "What you did", hint: "Put each point on its own line. Start with a verb, and add a number if you have a true one.", rows: 5 },
];
const SCHOOL: Field[] = [
  { key: "title", label: "Degree or course" },
  { key: "place", label: "School" },
  { key: "dates", label: "Dates" },
  { key: "text", label: "Details (optional)", rows: 2 },
];

type ListProps<T> = {
  title: string;
  add: string;
  empty: T;
  fields: Field[];
  items: T[];
  onChange: (items: T[]) => void;
};

function List<T extends object>({ title, add, empty, fields, items, onChange }: ListProps<T>) {
  const value = (item: T, key: string) => (item as Record<string, string>)[key];
  const set = (i: number, key: string, v: string) =>
    onChange(items.map((item, n) => (n === i ? { ...item, [key]: v } : item)));
  const move = (i: number, by: number) => {
    const next = [...items];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  return (
    <section>
      <h2>{title}</h2>
      {items.map((item, i) => {
        const name = value(item, fields[0].key) || `number ${i + 1}`;
        return (
          <fieldset className="resume-item" key={i}>
            <legend className="visually-hidden">{title}: {name}</legend>
            {fields.map((f) => (
              <label key={f.key}>
                {f.label}
                {f.rows ? (
                  <textarea rows={f.rows} value={value(item, f.key)} onChange={(e) => set(i, f.key, e.target.value)} />
                ) : (
                  <input value={value(item, f.key)} onChange={(e) => set(i, f.key, e.target.value)} />
                )}
                {f.hint && <small>{f.hint}</small>}
              </label>
            ))}
            <div className="row">
              <button type="button" className="icon" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="icon" aria-label={`Move ${name} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="link danger-link" aria-label={`Remove ${name}`}
                onClick={() => confirm(`Remove “${name}”?`) && onChange(items.filter((_, n) => n !== i))}>Remove</button>
            </div>
          </fieldset>
        );
      })}
      <button type="button" className="button quiet" onClick={() => onChange([...items, { ...empty }])}>{add}</button>
    </section>
  );
}

export function ResumeForm({ initial, published }: { initial: Resume; published: boolean }) {
  const [resume, setResume] = useState(initial);
  const [shown, setShown] = useState(published);
  const [live, setLive] = useState(published);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<FormState>(null);

  const change = (part: Partial<Resume>) => {
    setResume((r) => ({ ...r, ...part }));
    setDirty(true);
    setState(null);
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    setBusy(true);
    let result: FormState;
    try {
      result = await saveResume(resume, shown);
    } catch {
      result = { error: "That didn't save. Your changes are still here: check your connection and try again." };
    }
    if (result?.ok) {
      setDirty(false);
      setLive(shown);
    }
    setState(result);
    setBusy(false);
  }

  const text = (key: "name" | "headline" | "address" | "phone" | "email" | "facebook", label: string, hint?: string) => (
    <label>
      {label}
      <input value={resume[key]} onChange={(e) => change({ [key]: e.target.value })} />
      {hint && <small>{hint}</small>}
    </label>
  );

  return (
    <form className="resume-form" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="save-bar">
        <p role="status">
          <span className={live ? "tag tag-live" : "tag"}>{live ? "Live" : "Hidden"}</span>{" "}
          {busy ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
        </p>
        <div className="row">
          {!dirty && <a href={live ? "/resume" : "/admin/preview/resume"} target="_blank">{live ? "View resume" : "Preview"}</a>}
          <button className="button" disabled={busy || !dirty}>Save resume</button>
        </div>
        <FormMessage state={state} />
      </div>

      <label className="check">
        <input type="checkbox" checked={shown} onChange={(e) => { setShown(e.target.checked); setDirty(true); setState(null); }} />
        <span>Show my resume<small>Links the copyright line in the footer to it. Search engines are asked not to list it.</small></span>
      </label>

      <section>
        <h2>You</h2>
        <div className="resume-item">
          {text("name", "Name")}
          {text("headline", "What you do", "Use the title of the job you want.")}
          <label>
            Profile
            <textarea rows={5} value={resume.summary} onChange={(e) => change({ summary: e.target.value })} />
            <small>Two or three sentences: what you do, for whom, and what you’re good at.</small>
          </label>
        </div>
      </section>
      <section>
        <h2>Contact</h2>
        <div className="resume-item">
          <p className="muted">Anyone who opens your resume can see these. Anything you leave empty stays off the page.</p>
          {text("address", "Address", "City and province are enough for most employers. A full street address is public once saved.")}
          {text("phone", "Phone number")}
          {text("email", "Email")}
          {text("facebook", "Facebook", "Paste your profile address or type your username.")}
        </div>
      </section>
      <List title="Other links" add="Add a link" empty={{ label: "", url: "" }} items={resume.links}
        fields={[{ key: "label", label: "Name" }, { key: "url", label: "Web address" }]} onChange={(links) => change({ links })} />
      <List<Entry> title="Experience" add="Add a job" empty={emptyEntry} fields={JOB} items={resume.experience}
        onChange={(experience) => change({ experience })} />
      <List<Entry> title="Selected work" add="Add a project" empty={emptyEntry} fields={WORK} items={resume.work}
        onChange={(work) => change({ work })} />
      <List title="Skills" add="Add a skill group" empty={{ name: "", items: "" }} items={resume.skills}
        fields={[{ key: "name", label: "Group" }, { key: "items", label: "Skills", hint: "Separate them with commas." }]}
        onChange={(skills) => change({ skills })} />
      <List<Entry> title="Education" add="Add education" empty={emptyEntry} fields={SCHOOL} items={resume.education}
        onChange={(education) => change({ education })} />
    </form>
  );
}
