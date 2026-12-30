import type { Metadata } from "next";
import { LibraryList } from "@/components/LibraryList";
import { getBooks } from "@/lib/public-data";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Library",
  description: "Every book and story by Omar, free to read online.",
  alternates: { canonical: "/library" },
};

export default async function Library() {
  const books = await getBooks();
  return (
    <div className="wrap library">
      <h1>Library</h1>
      {books.length === 0 ? (
        <p className="empty">No books yet. The first one is being written.</p>
      ) : (
        <LibraryList books={books} />
      )}
    </div>
  );
}
