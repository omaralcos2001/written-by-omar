"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { deleteChapter, saveChapter } from "@/app/admin/actions";
import { chapterPath } from "@/lib/format";
import type { Chapter } from "@/lib/types";
import { ActionButton } from "./ActionButton";
import { RichText } from "./RichText";

type Props = {
  chapter: Chapter;
  book: { id: string; slug: string; title: string; published: boolean };
};

export function ChapterEditor({ chapter, book }: Props) {
  const [title, setTitle] = useState(chapter.title);
  const [published, setPublished] = useState(chapter.published);
  const [status, setStatus] = useState<"saved" | "unsaved" | "saving">("saved");
  const [error, setError] = useState("");
  const draft = useRef({ title: chapter.title, html: chapter.content_html });
  const version = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const edited = useCallback((part: Partial<{ title: string; html: string }>) => {
    draft.current = { ...draft.current, ...part };
    version.current++;
    setStatus("unsaved");
  }, []);

  // Saves run one after another, so an older one can never overwrite a newer one.
  const save = useCallback((publish: boolean) => {
    const job = queue.current.then(async () => {
      const at = version.current;
      setStatus("saving");
      try {
        const result = await saveChapter(chapter.id, { ...draft.current, published: publish });
        if (result.error) throw new Error(result.error);
        setPublished(publish);
        setError("");
        setStatus(version.current === at ? "saved" : "unsaved");
        return true;
      } catch {
        setError("This didn't save. Your text is still here: check your connection, then save again.");
        setStatus("unsaved");
        return false;
      }
    });
    queue.current = job;
    return job;
  }, [chapter.id]);

  // Drafts save themselves. Published chapters wait for "Update", so readers
  // never see a half-finished edit.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (published || status !== "unsaved" || error) return;
    const timer = setTimeout(() => save(false), 2500);
    return () => clearTimeout(timer);
  }, [published, status, error, tick, save]);

  useEffect(() => {
    if (status === "saved") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [status]);

  async function preview() {
    const tab = window.open("about:blank", "_blank");
    if (await save(published)) tab?.location.assign(`/admin/preview/${chapter.id}`);
    else tab?.close();
  }

  const live = published && book.published;
  return (
    <div className="chapter-editor">
      <div className="save-bar">
        <p role="status">
          <span className={published ? "tag tag-live" : "tag"}>{published ? "Published" : "Draft"}</span>{" "}
          {status === "saving" ? "Saving…" : status === "unsaved" ? "Unsaved changes" : "All changes saved"}
        </p>
        <div className="row">
          {published ? (
            <>
              {live && <a href={chapterPath(book.slug, chapter.number)} target="_blank">View chapter</a>}
              <button className="button quiet" disabled={status === "saving"} onClick={() => save(false)}>Unpublish</button>
              <button className="button" disabled={status !== "unsaved"} onClick={() => save(true)}>Update</button>
            </>
          ) : (
            <>
              <button className="button quiet" onClick={preview}>Preview</button>
              <button className="button quiet" disabled={status !== "unsaved"} onClick={() => save(false)}>Save draft</button>
              <button className="button" disabled={status === "saving"} onClick={() => save(true)}>Publish chapter</button>
            </>
          )}
        </div>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {published && !book.published && (
        <p className="notice">Readers can’t see this yet, because the book is still a draft. Publish the book to make it live.</p>
      )}
      <label className="chapter-title-field">
        <span>Chapter {chapter.number}</span>
        <input value={title} placeholder="Chapter title (optional)" maxLength={200}
          onChange={(e) => { setTitle(e.target.value); edited({ title: e.target.value }); setTick((t) => t + 1); }} />
      </label>
      <RichText html={chapter.content_html} folder={`books/${book.id}`} label="Chapter text" placeholder="Start writing…"
        onChange={(html) => { edited({ html }); setTick((t) => t + 1); }} />
      <div className="delete-chapter">
        <ActionButton className="link danger-link" action={async () => { setStatus("saved"); await deleteChapter(chapter.id); }}
          confirm={`Delete chapter ${chapter.number}? This can't be undone.`}>
          Delete this chapter
        </ActionButton>
      </div>
    </div>
  );
}
