import Link from "next/link";
import type { Book, Chapter } from "@/lib/types";
import { chapterName, chapterPath, readingTime } from "@/lib/format";
import { Comments } from "./Comments";
import { ReaderSettings } from "./ReaderSettings";

type Props = {
  book: Pick<Book, "slug" | "title" | "status" | "chapters">;
  chapter: Chapter;
  html: string;
  preview?: boolean;
};

// Applies the saved text size and page colour before the first paint.
const applySaved = `try{var d=document.documentElement;d.dataset.page=localStorage.getItem("reader:page")||"";d.dataset.size=localStorage.getItem("reader:size")||"2"}catch(e){}`;

export function Reader({ book, chapter, html, preview }: Props) {
  const next = book.chapters.find((c) => c.number > chapter.number);
  const previous = book.chapters.findLast((c) => c.number < chapter.number);

  return (
    <div className="reader">
      <script dangerouslySetInnerHTML={{ __html: applySaved }} />
      <header className="reader-bar">
        {preview ? (
          <Link href={`/admin/chapters/${chapter.id}`}>Back to editing</Link>
        ) : (
          <Link href={`/book/${book.slug}`}>{book.title}</Link>
        )}
        <ReaderSettings slug={preview ? null : book.slug} number={chapter.number} />
      </header>
      <main className="page">
        <h1>
          {chapter.title ? (
            <>
              <span className="page-number">Chapter {chapter.number}</span>
              {chapter.title}
            </>
          ) : (
            `Chapter ${chapter.number}`
          )}
        </h1>
        <p className="page-time">{readingTime(chapter.word_count)}</p>
        <div className="prose story" dangerouslySetInnerHTML={{ __html: html }} />
        {!preview && (
          <nav className="page-nav" aria-label="Chapters">
            {next ? (
              <Link className="page-next" href={chapterPath(book.slug, next.number)}>
                <span>Next</span>
                {chapterName(next)}
              </Link>
            ) : (
              <p className="page-end">
                {book.status === "complete" ? "The end." : "That’s the latest chapter. More to come."}
              </p>
            )}
            <p className="page-links">
              {previous && (
                <Link href={chapterPath(book.slug, previous.number)}>Previous: {chapterName(previous)}</Link>
              )}
              <Link href={`/book/${book.slug}`}>All chapters</Link>
              <Link href="/library">Library</Link>
            </p>
          </nav>
        )}
        {!preview && <Comments key={chapter.id} chapterId={chapter.id} />}
      </main>
    </div>
  );
}
