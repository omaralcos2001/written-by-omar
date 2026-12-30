"use client";
import { useEffect, useState } from "react";
import {
  commentsOpen, deleteMyComment, loadComments, postComment, type Comment,
} from "@/lib/comments";

const MAX = 2000;
const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

/** The reader's secret stays in this browser. It is what makes the flower name theirs. */
function readerToken() {
  const saved = localStorage.getItem("reader:token");
  if (saved) return saved;
  const token = crypto.randomUUID() + crypto.randomUUID();
  localStorage.setItem("reader:token", token);
  return token;
}

export function Comments({ chapterId }: { chapterId: string }) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    try {
      setName(localStorage.getItem("reader:name") ?? "");
    } catch {}
    Promise.all([loadComments(chapterId), commentsOpen()])
      .then(([page, isOpen]) => {
        if (!current) return;
        setComments(page.comments);
        setMore(page.more);
        setOpen(isOpen);
      })
      .catch(() => current && setUnavailable(true));
    return () => {
      current = false;
    };
  }, [chapterId]);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work. Try again.");
    }
    setBusy(false);
  }

  const post = () =>
    run(async () => {
      let token: string;
      try {
        token = readerToken();
      } catch {
        throw new Error("Your browser is blocking storage for this site, which comments need to remember your name.");
      }
      const comment = await postComment(chapterId, token, text);
      setComments((list) => [comment, ...(list ?? [])]);
      setText("");
      setName(comment.name);
      setNotice(`Posted as ${comment.name}.`);
      try {
        localStorage.setItem("reader:name", comment.name);
      } catch {}
    });

  const remove = (id: string) =>
    run(async () => {
      if (!window.confirm("Delete your comment?")) return;
      if (!(await deleteMyComment(id, readerToken()))) {
        throw new Error("That comment couldn't be deleted. Reload the page and try again.");
      }
      setComments((list) => list!.filter((c) => c.id !== id));
      setNotice("Comment deleted.");
    });

  const older = () =>
    run(async () => {
      const page = await loadComments(chapterId, comments!.at(-1));
      setComments((list) => [...list!, ...page.comments]);
      setMore(page.more);
    });

  if (unavailable) {
    return (
      <section className="comments">
        <h2>Comments</h2>
        <p className="comments-quiet">Comments couldn’t be loaded. Reload the page to try again.</p>
      </section>
    );
  }
  if (!comments || (!open && comments.length === 0)) return null;

  return (
    <section className="comments" aria-labelledby="comments-title">
      <h2 id="comments-title">Comments</h2>
      {open ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            post();
          }}
        >
          <label htmlFor="comment">What did you think of this chapter?</label>
          <textarea id="comment" rows={4} maxLength={MAX} required value={text}
            onChange={(e) => setText(e.target.value)} aria-describedby="comment-help" />
          <p id="comment-help" className="comments-quiet">
            {name
              ? `You’re commenting as ${name}. Everyone can read this.`
              : "No account needed. You’ll be given a flower for a name, and everyone can read your comment."}
            {text.length > MAX - 200 && ` ${MAX - text.length} characters left.`}
          </p>
          <button disabled={busy || !text.trim()}>{busy ? "Posting…" : "Post comment"}</button>
        </form>
      ) : (
        <p className="comments-quiet">Comments are closed.</p>
      )}
      <p role="status" className="comments-notice">{notice}</p>
      {error && <p role="alert" className="comments-error">{error}</p>}

      {comments.length === 0 ? (
        <p className="comments-quiet">No comments yet. Be the first.</p>
      ) : (
        <ul>
          {comments.map((c) => (
            <li key={c.id}>
              <p className="comment-by">
                <strong>{c.name}</strong>
                <time dateTime={c.created_at}>{formatDay(c.created_at)}</time>
                {c.name === name && (
                  <button onClick={() => remove(c.id)} disabled={busy}>Delete</button>
                )}
              </p>
              <p className="comment-body">{c.body}</p>
            </li>
          ))}
        </ul>
      )}
      {more && <button onClick={older} disabled={busy}>Show older comments</button>}
    </section>
  );
}
