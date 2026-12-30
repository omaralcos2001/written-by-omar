import { ActionButton } from "@/components/admin/ActionButton";
import { chapterPath, formatDate } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase-server";
import { blockReader, deleteComment, openComments } from "../../actions";

type Row = {
  id: string;
  name: string;
  body: string;
  created_at: string;
  chapter: { number: number; title: string; book: { slug: string; title: string } };
};

const LIMIT = 100;

export default async function CommentsPage() {
  const { db } = await requireAdmin();
  const [{ data, error }, settings] = await Promise.all([
    db
      .from("comments")
      .select("id, name, body, created_at, chapter:chapters(number, title, book:books(slug, title))")
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    db.from("settings").select("comments_open").single(),
  ]);

  if (error || settings.error) {
    return (
      <>
        <h1>Comments</h1>
        <p className="notice">
          Comments aren’t set up in the database yet. In Supabase, open SQL Editor, paste all of
          supabase/comments.sql, and run it. Then reload this page.
        </p>
      </>
    );
  }

  const comments = data as unknown as Row[];
  const open = settings.data.comments_open as boolean;
  return (
    <>
      <h1>Comments</h1>
      <div className="row">
        <p>{open ? "Readers can comment on every published chapter." : "Comments are closed. Readers can still see the ones already posted."}</p>
        <ActionButton className="button quiet" action={openComments.bind(null, !open)}>
          {open ? "Close comments" : "Open comments"}
        </ActionButton>
      </div>
      {comments.length === 0 ? (
        <p className="empty admin-comments">No comments yet. New ones appear here, newest first.</p>
      ) : (
        <ul className="admin-comments">
          {comments.map((c) => (
            <li key={c.id}>
              <p>
                <strong>{c.name}</strong>{" "}
                <span className="muted">
                  on <a href={chapterPath(c.chapter.book.slug, c.chapter.number)} target="_blank">
                    {c.chapter.book.title}, chapter {c.chapter.number}
                  </a>, {formatDate(c.created_at)}
                </span>
              </p>
              <p className="comment-body">{c.body}</p>
              <div className="row">
                <ActionButton className="link" action={deleteComment.bind(null, c.id)} confirm={`Delete this comment by ${c.name}?`}>
                  Delete
                </ActionButton>
                <ActionButton className="link danger-link" action={blockReader.bind(null, c.id)}
                  confirm={`Block ${c.name}? This deletes everything they've written and stops them commenting from that browser.`}>
                  Block {c.name}
                </ActionButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      {comments.length === LIMIT && <p className="muted">Showing the newest {LIMIT}.</p>}
    </>
  );
}
