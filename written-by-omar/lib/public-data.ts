import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, isConfigured } from "./env";
import { readResume, type Resume } from "./resume";
import type { Book, Chapter, Settings } from "./types";

// Visitors' view of the database. It has no login, so the database rules only
// ever let it see published work.
const db = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } })
  : null;

const BOOK_FIELDS =
  "id, slug, title, subtitle, description, genre, status, color, cover_path, published, published_at, updated_at, chapters(id, number, title, word_count, published, published_at)";

const defaults: Settings = {
  tagline: "Stories, one chapter at a time.",
  about_html: "",
  photo_path: null,
  email: "",
  links: [],
};

/**
 * While the site is being built, a database that is not ready yet gives an empty
 * page rather than a failed build. Once live, an error is thrown instead, and
 * Next.js keeps serving the last good copy of the page.
 */
function fail<T>(fallback: T, message: string): T {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    console.warn(`[build] Database not ready: ${message}`);
    return fallback;
  }
  throw new Error(`Database error: ${message}`);
}
const NOT_CONFIGURED = "the Supabase environment variables are missing. See README.md.";

export const getSettings = cache(async (): Promise<Settings> => {
  if (!db) return fail(defaults, NOT_CONFIGURED);
  const { data, error } = await db
    .from("settings")
    .select("tagline, about_html, photo_path, email, links")
    .maybeSingle();
  if (error) return fail(defaults, error.message);
  return (data as Settings | null) ?? defaults;
});

export const getBooks = cache(async (): Promise<Book[]> => {
  if (!db) return fail([], NOT_CONFIGURED);
  const { data, error } = await db
    .from("books")
    .select(BOOK_FIELDS)
    .order("published_at", { ascending: false })
    .order("number", { referencedTable: "chapters" });
  if (error) return fail([], error.message);
  return data as unknown as Book[];
});

export const getBook = cache(async (slug: string): Promise<Book | null> => {
  if (!db) return fail(null, NOT_CONFIGURED);
  const { data, error } = await db
    .from("books")
    .select(BOOK_FIELDS)
    .eq("slug", slug)
    .order("number", { referencedTable: "chapters" })
    .maybeSingle();
  if (error) return fail(null, error.message);
  return data as unknown as Book | null;
});

export const getChapter = cache(async (bookId: string, number: number): Promise<Chapter | null> => {
  if (!db) return fail(null, NOT_CONFIGURED);
  const { data, error } = await db
    .from("chapters")
    .select("*")
    .eq("book_id", bookId)
    .eq("number", number)
    .maybeSingle();
  if (error) return fail(null, error.message);
  return data as Chapter | null;
});

/** The resume, or null while it is switched off (the database then returns nothing). */
export const getResume = cache(async (): Promise<Resume | null> => {
  if (!db) return fail(null, NOT_CONFIGURED);
  const { data, error } = await db.from("resume").select("content").maybeSingle();
  // The table is optional: without it the site works as before, with no resume.
  if (error?.code === "PGRST205" || error?.code === "42P01") return null;
  if (error) return fail(null, error.message);
  return data ? readResume(data.content) : null;
});
