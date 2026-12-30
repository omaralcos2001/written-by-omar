import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Shelf } from "@/components/Shelf";
import { imageUrl } from "@/lib/env";
import { chapterName, chapterPath, formatDate, readingTime } from "@/lib/format";
import { cleanHtml } from "@/lib/html";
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
      <section className="hero">
        <div className="hero-words">
          <h1>Written by Omar</h1>
          <p>{settings.tagline}</p>
        </div>
        <Shelf books={books} />
      </section>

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

      <section className="about" id="about">
        <div className={settings.photo_path ? "wrap about-grid" : "wrap"}>
          {settings.photo_path && (
            <div className="about-photo">
              <Image src={imageUrl(settings.photo_path)} alt="Omar" fill sizes="(max-width: 800px) 90vw, 360px" />
            </div>
          )}
          <div>
            <h2>About Omar</h2>
            {settings.about_html ? (
              <div className="prose" dangerouslySetInnerHTML={{ __html: cleanHtml(settings.about_html) }} />
            ) : (
              <p className="prose">Omar writes stories and publishes them here, chapter by chapter, for anyone to read.</p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
