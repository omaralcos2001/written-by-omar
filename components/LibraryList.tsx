"use client";
import Link from "next/link";
import { useState } from "react";
import type { Book } from "@/lib/types";
import { plural } from "@/lib/format";
import { Cover } from "./Cover";

export function LibraryList({ books }: { books: Book[] }) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const genres = [...new Set(books.map((b) => b.genre).filter(Boolean))].sort();
  const q = query.trim().toLowerCase();
  const shown = books.filter(
    (b) =>
      (!genre || b.genre === genre) &&
      (!q || `${b.title} ${b.subtitle} ${b.description} ${b.genre}`.toLowerCase().includes(q)),
  );

  return (
    <>
      {books.length > 3 && (
        <div className="filters">
          <label>
            Search
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          {genres.length > 1 && (
            <label>
              Genre
              <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                <option value="">All genres</option>
                {genres.map((g) => <option key={g}>{g}</option>)}
              </select>
            </label>
          )}
        </div>
      )}
      <ul className="book-grid">
        {shown.map((b, i) => (
          <li key={b.id}>
            <Link href={`/book/${b.slug}`}>
              <Cover book={b} sizes="(max-width: 600px) 45vw, (max-width: 1000px) 30vw, 260px" priority={i < 4} />
              <span className="book-grid-title">{b.title}</span>
              <span className="book-grid-meta">
                {plural(b.chapters.length, "chapter")}, {b.status === "complete" ? "complete" : "still being written"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="empty" role="status">
        {shown.length === 0 ? "No books match. Try a different word or genre." : ""}
      </p>
    </>
  );
}
