import Link from "next/link";
import type { Book } from "@/lib/types";
import { bookColor, plural, totalWords } from "@/lib/format";

/** Each spine's thickness follows the book's length, so the shelf grows as chapters are added. */
export function Shelf({ books }: { books: Book[] }) {
  return (
    <nav className="shelf" aria-label="Books on the shelf">
      {books.length === 0 ? (
        <p className="shelf-empty">The first book is being written. Come back soon.</p>
      ) : (
        <ul>
          {books.map((b) => {
            const words = totalWords(b.chapters);
            const c = bookColor(b.color);
            const width = Math.round(Math.min(132, 58 + Math.sqrt(words) * 0.26));
            const height = 74 + ((b.title.length * 7) % 5) * 6; // percent of the shelf
            return (
              <li key={b.id} style={{ height: `${height}%` }}>
                <Link
                  href={`/book/${b.slug}`}
                  className="spine"
                  style={{ width, background: c.bg, color: c.fg }}
                  title={`${b.title}, ${plural(b.chapters.length, "chapter")}`}
                >
                  <span className="spine-title">{b.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
