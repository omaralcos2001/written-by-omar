import Link from "next/link";
import { Cover } from "@/components/Cover";
import { NewBook } from "@/components/admin/NewBook";
import { plural, totalWords } from "@/lib/format";
import { getAdmin } from "@/lib/supabase-server";
import type { Book } from "@/lib/types";

export default async function Dashboard() {
  const admin = await getAdmin();
  if (!admin) return null; // The layout shows the sign-in form.
  const { data, error } = await admin.db
    .from("books")
    .select("*, chapters(id, number, title, word_count, published, published_at)")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  const books = data as Book[];

  return (
    <>
      <h1>Your books</h1>
      <NewBook />
      {books.length === 0 ? (
        <p className="empty">No books yet. Type a title above to start your first one. It stays private until you publish it.</p>
      ) : (
        <ul className="admin-books">
          {books.map((b) => {
            const live = b.chapters.filter((c) => c.published).length;
            return (
              <li key={b.id}>
                <Link href={`/admin/books/${b.id}`}>
                  <Cover book={b} sizes="64px" />
                  <span>
                    <strong>{b.title}</strong>
                    <span className="muted">
                      {plural(b.chapters.length, "chapter")} ({live} published), {plural(totalWords(b.chapters), "word")}
                    </span>
                  </span>
                  <span className={b.published ? "tag tag-live" : "tag"}>{b.published ? "Published" : "Draft"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
