import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/Cover";
import { StartReading } from "@/components/StartReading";
import { SITE_URL, imageUrl } from "@/lib/env";
import { chapterPath, plural, readingTime, totalWords } from "@/lib/format";
import { excerpt } from "@/lib/html";
import { getBook } from "@/lib/public-data";

export const revalidate = 300;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = await getBook((await params).slug);
  if (!book) return {};
  const description = excerpt(book.description.replace(/\s+/g, " ")) || `Read ${book.title} by Omar online.`;
  return {
    title: book.title,
    description,
    alternates: { canonical: `/book/${book.slug}` },
    openGraph: {
      type: "book",
      title: book.title,
      description,
      url: `/book/${book.slug}`,
      ...(book.cover_path && { images: [{ url: imageUrl(book.cover_path), alt: `Cover of ${book.title}` }] }),
    },
  };
}

export default async function BookPage({ params }: Props) {
  const book = await getBook((await params).slug);
  if (!book) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: book.title,
    author: { "@type": "Person", name: "Omar", url: SITE_URL },
    url: `${SITE_URL}/book/${book.slug}`,
    ...(book.genre && { genre: book.genre }),
    ...(book.description && { description: book.description }),
    ...(book.cover_path && { image: imageUrl(book.cover_path) }),
    isAccessibleForFree: true,
  };

  return (
    <article className="wrap book">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="book-cover">
        <Cover book={book} sizes="(max-width: 800px) 60vw, 340px" priority />
      </div>
      <div className="book-details">
        <h1>{book.title}</h1>
        {book.subtitle && <p className="book-subtitle">{book.subtitle}</p>}
        <dl className="facts">
          {book.genre && <div><dt>Genre</dt><dd>{book.genre}</dd></div>}
          <div><dt>Status</dt><dd>{book.status === "complete" ? "Complete" : "Still being written"}</dd></div>
          {book.chapters.length > 0 && (
            <div><dt>Length</dt><dd>{plural(book.chapters.length, "chapter")}, {readingTime(totalWords(book.chapters))}</dd></div>
          )}
        </dl>
        {book.description.split(/\n\s*\n/).filter(Boolean).map((p, i) => (
          <p className="book-description" key={i}>{p}</p>
        ))}
        {book.chapters.length > 0 ? (
          <>
            <StartReading slug={book.slug} numbers={book.chapters.map((c) => c.number)} />
            <h2>Chapters</h2>
            <ol className="chapter-list">
              {book.chapters.map((c) => (
                <li key={c.id}>
                  <Link href={chapterPath(book.slug, c.number)}>
                    <span className="chapter-number">{c.number}</span>
                    <span className="chapter-title">{c.title || `Chapter ${c.number}`}</span>
                    <span className="chapter-time">{readingTime(c.word_count)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="empty">The first chapter isn’t out yet.</p>
        )}
      </div>
    </article>
  );
}
