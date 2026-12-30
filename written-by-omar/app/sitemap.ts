import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { chapterPath } from "@/lib/format";
import { getBooks } from "@/lib/public-data";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const books = await getBooks();
  return [
    { url: SITE_URL },
    { url: `${SITE_URL}/library` },
    { url: `${SITE_URL}/about` },
    ...books.flatMap((b) => [
      { url: `${SITE_URL}/book/${b.slug}`, lastModified: b.updated_at },
      ...b.chapters.map((c) => ({
        url: SITE_URL + chapterPath(b.slug, c.number),
        lastModified: c.published_at ?? undefined,
      })),
    ]),
  ];
}
