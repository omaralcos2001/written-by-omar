import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reader } from "@/components/Reader";
import { SITE_URL, imageUrl } from "@/lib/env";
import { chapterName, chapterPath } from "@/lib/format";
import { cleanHtml, excerpt, htmlToText } from "@/lib/html";
import { getBook, getChapter } from "@/lib/public-data";

export const revalidate = 300;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string; chapter: string }> };

async function load({ params }: Props) {
  const { slug, chapter } = await params;
  const number = Number(/^chapter-([1-9]\d{0,5})$/.exec(chapter)?.[1]);
  if (!number) return null;
  const book = await getBook(slug);
  const found = book && (await getChapter(book.id, number));
  return found ? { book, chapter: found } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const data = await load(props);
  if (!data) return {};
  const { book, chapter } = data;
  const title = `${chapterName(chapter)}, ${book.title}`;
  const description = excerpt(htmlToText(chapter.content_html));
  const url = chapterPath(book.slug, chapter.number);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      ...(book.cover_path && { images: [{ url: imageUrl(book.cover_path), alt: `Cover of ${book.title}` }] }),
    },
  };
}

export default async function ReadPage(props: Props) {
  const data = await load(props);
  if (!data) notFound();
  const { book, chapter } = data;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Chapter",
    name: chapterName(chapter),
    position: chapter.number,
    datePublished: chapter.published_at,
    author: { "@type": "Person", name: "Omar", url: SITE_URL },
    isPartOf: { "@type": "Book", name: book.title, url: `${SITE_URL}/book/${book.slug}` },
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Reader book={book} chapter={chapter} html={cleanHtml(chapter.content_html)} />
    </>
  );
}
