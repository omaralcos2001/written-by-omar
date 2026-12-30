import Link from "next/link";
import { notFound } from "next/navigation";
import { ChapterEditor } from "@/components/admin/ChapterEditor";
import { requireAdmin } from "@/lib/supabase-server";
import type { Chapter } from "@/lib/types";

export default async function EditChapter({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireAdmin();
  const { data } = await db
    .from("chapters")
    .select("*, book:books(id, slug, title, published)")
    .eq("id", (await params).id)
    .maybeSingle();
  if (!data) notFound();
  const { book, ...chapter } = data as Chapter & {
    book: { id: string; slug: string; title: string; published: boolean };
  };
  return (
    <>
      <p><Link href={`/admin/books/${book.id}`}>Back to {book.title}</Link></p>
      <ChapterEditor key={chapter.id} chapter={chapter} book={book} />
    </>
  );
}
