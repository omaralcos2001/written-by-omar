"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SITE_URL } from "@/lib/env";
import { COLORS, slugify } from "@/lib/format";
import { readResume, resumeProblem, type Resume } from "@/lib/resume";
import { cleanHtml, countWords } from "@/lib/html";
import { requireAdmin, serverClient } from "@/lib/supabase-server";

export type FormState = { error?: string; ok?: string } | null;

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const refreshSite = () => revalidatePath("/", "layout");
const SAVE_FAILED = "That didn't save. Check your connection and try again.";

// ---------- Signing in ----------
export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const db = await serverClient();
  const { error } = await db.auth.signInWithPassword({
    email: text(form, "email"),
    password: String(form.get("password") ?? ""),
  });
  if (error) {
    return {
      error:
        error.status === 429
          ? "Too many attempts. Wait a few minutes, then try again."
          : "That email and password don't match an administrator.",
    };
  }
  const { data: isAdmin } = await db.rpc("is_admin");
  if (isAdmin !== true) {
    await db.auth.signOut({ scope: "local" });
    return { error: "That email and password don't match an administrator." };
  }
  redirect("/admin");
}

export async function signOut() {
  const db = await serverClient();
  await db.auth.signOut({ scope: "local" });
  redirect("/admin");
}

export async function sendReset(_: FormState, form: FormData): Promise<FormState> {
  const db = await serverClient();
  await db.auth.resetPasswordForEmail(text(form, "email"), { redirectTo: `${SITE_URL}/admin/confirm` });
  // Same answer either way, so nobody can use this to find the admin's address.
  return { ok: "If that address belongs to the administrator, a reset link is on its way. Open it in this browser." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const password = String(form.get("password") ?? "");
  if (password.length < 12) return { error: "Use at least 12 characters." };
  if (password !== form.get("again")) return { error: "The two passwords don't match." };
  const { error } = await db.auth.updateUser({ password });
  return error ? { error: error.message } : { ok: "Password changed." };
}

// ---------- Books ----------
export async function createBook(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const title = text(form, "title");
  if (!title) return { error: "Give the book a title." };
  const base = slugify(title) || "book";
  const { data: taken } = await db.from("books").select("slug").like("slug", `${base}%`);
  const slugs = new Set(taken?.map((b) => b.slug));
  let slug = base;
  for (let n = 2; slugs.has(slug); n++) slug = `${base}-${n}`;
  const names = Object.keys(COLORS);
  const { count } = await db.from("books").select("id", { count: "exact", head: true });
  const { data, error } = await db
    .from("books")
    .insert({ title, slug, color: names[(count ?? 0) % names.length] })
    .select("id")
    .single();
  if (error) return { error: SAVE_FAILED };
  redirect(`/admin/books/${data.id}`);
}

export async function saveBook(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const title = text(form, "title");
  const slug = slugify(text(form, "slug"));
  if (!title) return { error: "Give the book a title." };
  if (!slug) return { error: "The web address needs at least one letter or number." };
  const { error } = await db
    .from("books")
    .update({
      title,
      slug,
      subtitle: text(form, "subtitle"),
      description: text(form, "description").replace(/\r\n/g, "\n"),
      genre: text(form, "genre"),
      status: form.get("status") === "complete" ? "complete" : "ongoing",
      color: text(form, "color") in COLORS ? text(form, "color") : "brick",
    })
    .eq("id", id)
    .select("id")
    .single();
  if (error?.code === "23505") return { error: "Another book already uses that web address." };
  if (error) return { error: SAVE_FAILED };
  refreshSite();
  return { ok: "Book saved." };
}

export async function publishBook(id: string, published: boolean) {
  const { db } = await requireAdmin();
  const { error } = await db.from("books").update({ published }).eq("id", id);
  if (error) throw new Error(SAVE_FAILED);
  refreshSite();
}

export async function setCover(id: string, path: string | null) {
  const { db } = await requireAdmin();
  const { data: old } = await db.from("books").select("cover_path").eq("id", id).single();
  const { error } = await db.from("books").update({ cover_path: path }).eq("id", id);
  if (error) throw new Error(SAVE_FAILED);
  if (old?.cover_path) await db.storage.from("images").remove([old.cover_path]);
  refreshSite();
}

async function removeFolder(db: SupabaseClient, folder: string) {
  for (;;) {
    const { data } = await db.storage.from("images").list(folder, { limit: 100 });
    if (!data?.length) return;
    const { error } = await db.storage.from("images").remove(data.map((f) => `${folder}/${f.name}`));
    if (error || data.length < 100) return;
  }
}

export async function deleteBook(id: string) {
  const { db } = await requireAdmin();
  const { error } = await db.from("books").delete().eq("id", id);
  if (error) throw new Error(SAVE_FAILED);
  await removeFolder(db, `books/${id}`);
  refreshSite();
  redirect("/admin");
}

// ---------- Chapters ----------
export async function createChapter(bookId: string) {
  const { db } = await requireAdmin();
  const { data: last } = await db
    .from("chapters")
    .select("number")
    .eq("book_id", bookId)
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await db
    .from("chapters")
    .insert({ book_id: bookId, number: (last?.number ?? 0) + 1 })
    .select("id")
    .single();
  if (error) throw new Error(SAVE_FAILED);
  redirect(`/admin/chapters/${data.id}`);
}

export async function saveChapter(
  id: string,
  input: { title: string; html: string; published: boolean },
): Promise<{ error?: string; savedAt?: string }> {
  const { db } = await requireAdmin();
  const content_html = cleanHtml(input.html);
  const { data, error } = await db
    .from("chapters")
    .update({
      title: input.title.trim(),
      content_html,
      word_count: countWords(content_html),
      published: input.published,
    })
    .eq("id", id)
    .select("updated_at")
    .single();
  if (error) return { error: SAVE_FAILED };
  refreshSite();
  return { savedAt: data.updated_at };
}

export async function moveChapter(id: string, direction: 1 | -1) {
  const { db } = await requireAdmin();
  const { error } = await db.rpc("move_chapter", { chapter: id, direction });
  if (error) throw new Error(SAVE_FAILED);
  refreshSite();
}

export async function deleteChapter(id: string) {
  const { db } = await requireAdmin();
  const { data, error } = await db.from("chapters").delete().eq("id", id).select("book_id").single();
  if (error) throw new Error(SAVE_FAILED);
  refreshSite();
  redirect(`/admin/books/${data.book_id}`);
}

// ---------- Home and About ----------
export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const links: { label: string; url: string }[] = [];
  for (let i = 0; i < 4; i++) {
    const label = text(form, `label${i}`);
    const url = text(form, `url${i}`);
    if (!label && !url) continue;
    if (!label || !/^https?:\/\/\S+\.\S+$/.test(url)) {
      return { error: `Link ${i + 1} needs a name and a full address starting with https://` };
    }
    links.push({ label, url });
  }
  const { error } = await db
    .from("settings")
    .update({
      tagline: text(form, "tagline"),
      about_html: cleanHtml(String(form.get("about") ?? "")),
      email: text(form, "email"),
      links,
    })
    .eq("id", 1)
    .select("id")
    .single();
  if (error) return { error: SAVE_FAILED };
  refreshSite();
  return { ok: "Changes saved." };
}

export async function setPhoto(path: string | null) {
  const { db } = await requireAdmin();
  const { data: old } = await db.from("settings").select("photo_path").eq("id", 1).single();
  const { error } = await db.from("settings").update({ photo_path: path }).eq("id", 1);
  if (error) throw new Error(SAVE_FAILED);
  if (old?.photo_path) await db.storage.from("images").remove([old.photo_path]);
  refreshSite();
}

// ---------- Comments ----------
export async function deleteComment(id: string) {
  const { db } = await requireAdmin();
  const { error } = await db.from("comments").delete().eq("id", id);
  if (error) throw new Error(SAVE_FAILED);
  revalidatePath("/admin/comments");
}

export async function blockReader(commentId: string) {
  const { db } = await requireAdmin();
  const { error } = await db.rpc("block_reader", { comment: commentId });
  if (error) throw new Error(SAVE_FAILED);
  revalidatePath("/admin/comments");
}

export async function openComments(open: boolean) {
  const { db } = await requireAdmin();
  const { error } = await db.from("settings").update({ comments_open: open }).eq("id", 1);
  if (error) throw new Error(SAVE_FAILED);
  revalidatePath("/admin/comments");
}

// ---------- Resume ----------
export async function saveResume(input: Resume, published: boolean): Promise<FormState> {
  const { db } = await requireAdmin();
  const problem = resumeProblem(input);
  if (problem) return { error: problem };
  const content = readResume(input);
  if (published && !content.name) return { error: "Add your name before showing the resume." };
  const { error } = await db.from("resume").update({ content, published }).eq("id", 1).select("id").single();
  if (error) return { error: SAVE_FAILED };
  refreshSite();
  return { ok: published ? "Saved. Your resume is live." : "Saved. Only you can see it." };
}
