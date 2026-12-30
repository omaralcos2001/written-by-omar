import { notFound } from "next/navigation";
import { Reader } from "@/components/Reader";
import { cleanHtml } from "@/lib/html";
import { requireAdmin } from "@/lib/supabase-server";
import type { Book, Chapter } from "@/lib/types";

export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireAdmin();
  const { data } = await db
    .from("chapters")
    .select("*, book:books(slug, title, status)")
    .eq("id", (await params).id)
    .maybeSingle();
  if (!data) notFound();
  const { book, ...chapter } = data as Chapter & { book: Book };
  return <Reader book={{ ...book, chapters: [] }} chapter={chapter} html={cleanHtml(chapter.content_html)} preview />;
}
