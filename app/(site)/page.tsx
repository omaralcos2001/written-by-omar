import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { chapterName, chapterPath, formatDate, readingTime, totalWords } from "@/lib/format";
import { getBooks, getSettings } from "@/lib/public-data";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { tagline } = await getSettings();
  return { description: `${tagline} Books and stories by Omar, free to read online.`, alternates: { canonical: "/" } };
}

export default async function Home() {
  const [settings, books] = await Promise.all([getSettings(), getBooks()]);
  const latest = books
    .flatMap((book) => book.chapters.map((chapter) => ({ book, chapter })))
    .sort((a, b) => (b.chapter.published_at ?? "").localeCompare(a.chapter.published_at ?? ""))
    .slice(0, 5);

  return (
    <>
      <Hero
        tagline={settings.tagline}
        books={books.map((b) => ({
          slug: b.slug,
          title: b.title,
          color: b.color,
          words: totalWords(b.chapters),
          chapters: b.chapters.length,
        }))}
      />

      {latest.length > 0 && (
        <section className="latest wrap">
          <h2>Latest chapters</h2>
          <ul>
            {latest.map(({ book, chapter }) => (
              <li key={chapter.id}>
                <Link href={chapterPath(book.slug, chapter.number)}>
                  <span className="latest-title">{chapterName(chapter)}</span>
                  <span className="latest-book">{book.title}</span>
                  <span className="latest-meta">
                    {chapter.published_at && formatDate(chapter.published_at)}, {readingTime(chapter.word_count)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link className="button" href="/library">Browse the library</Link>
        </section>
      )}
    </>
  );
}
