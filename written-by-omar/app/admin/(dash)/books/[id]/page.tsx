import Link from "next/link";
import { notFound } from "next/navigation";
import { BookForm } from "@/components/admin/BookForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { imageUrl } from "@/lib/env";
import { plural } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase-server";
import type { Book } from "@/lib/types";
import { createChapter, deleteBook, moveChapter, publishBook, setCover } from "../../../actions";

export default async function EditBook({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireAdmin();
  const { id } = await params;
  const { data } = await db
    .from("books")
    .select("*, chapters(id, number, title, word_count, published, published_at)")
    .eq("id", id)
    .order("number", { referencedTable: "chapters" })
    .maybeSingle();
  if (!data) notFound();
  const book = data as Book;
  const live = book.chapters.filter((c) => c.published).length;

  return (
    <>
      <div className="admin-title">
        <h1>{book.title}</h1>
        <span className={book.published ? "tag tag-live" : "tag"}>{book.published ? "Published" : "Draft"}</span>
      </div>
      <div className="row">
        {book.published ? (
          <>
            <a className="button quiet" href={`/book/${book.slug}`} target="_blank">View book</a>
            <ActionButton className="button quiet" action={publishBook.bind(null, id, false)}
              confirm="Unpublish this book? Readers won't be able to open it or any of its chapters until you publish it again.">
              Unpublish book
            </ActionButton>
          </>
        ) : (
          <ActionButton className="button" action={publishBook.bind(null, id, true)}>Publish book</ActionButton>
        )}
      </div>
      {!book.published && (
        <p className="muted">Only you can see this book. Published chapters appear once the book itself is published.</p>
      )}
      {book.published && live === 0 && (
        <p className="notice">Readers can see this book, but none of its chapters are published yet.</p>
      )}

      <section>
        <h2>Chapters</h2>
        {book.chapters.length > 0 && (
          <ol className="admin-chapters">
            {book.chapters.map((c, i) => (
              <li key={c.id}>
                <Link href={`/admin/chapters/${c.id}`}>
                  <span className="chapter-number">{c.number}</span>
                  <span>{c.title || <em>Untitled</em>}</span>
                  <span className="muted">{plural(c.word_count, "word")}</span>
                </Link>
                <span className={c.published ? "tag tag-live" : "tag"}>{c.published ? "Published" : "Draft"}</span>
                <ActionButton className="icon" action={moveChapter.bind(null, c.id, -1)} disabled={i === 0} label={`Move chapter ${c.number} up`}>↑</ActionButton>
                <ActionButton className="icon" action={moveChapter.bind(null, c.id, 1)} disabled={i === book.chapters.length - 1} label={`Move chapter ${c.number} down`}>↓</ActionButton>
              </li>
            ))}
          </ol>
        )}
        <ActionButton className="button" action={createChapter.bind(null, id)}>Write a new chapter</ActionButton>
      </section>

      <section>
        <h2>Cover</h2>
        <ImagePicker
          current={book.cover_path && imageUrl(book.cover_path)}
          folder={`books/${id}`}
          save={setCover.bind(null, id)}
          name="cover"
          hint="A tall image works best, about 1600 × 2400 pixels. Without one, the title is set on the colour below."
        />
      </section>

      <section>
        <h2>Details</h2>
        <BookForm book={book} />
      </section>

      <section>
        <h2>Delete</h2>
        <p className="muted">Deletes the book, all its chapters and their images. This can’t be undone.</p>
        <ActionButton className="button danger" action={deleteBook.bind(null, id)} typeToConfirm={book.title}>
          Delete book
        </ActionButton>
      </section>
    </>
  );
}
