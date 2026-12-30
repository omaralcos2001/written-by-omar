import { SUPABASE_KEY, SUPABASE_URL } from "./env";

// Called from the reader's browser. Plain fetch keeps the reading page light, and
// lets the database see the visitor's own address when it checks for spam.
export type Comment = { id: string; name: string; body: string; created_at: string };

export const PAGE_SIZE = 30;
const FAILED = "That didn't work. Check your connection, then try again.";

async function call<T>(path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method: body ? "POST" : "GET",
      headers: { apikey: SUPABASE_KEY, ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new Error(FAILED);
  }
  const data = await response.json().catch(() => null);
  // P0001 marks messages the database wrote for readers.
  if (!response.ok) throw new Error(data?.code === "P0001" ? data.message : FAILED);
  return data as T;
}

/** Newest first. Asks for one extra, to know whether there are older ones. */
export async function loadComments(chapterId: string, before?: Comment) {
  const query = new URLSearchParams({
    select: "id,name,body,created_at",
    chapter_id: `eq.${chapterId}`,
    order: "created_at.desc,id.desc",
    limit: String(PAGE_SIZE + 1),
  });
  if (before) query.set("created_at", `lt.${before.created_at}`);
  const rows = await call<Comment[]>(`comments?${query}`);
  return { comments: rows.slice(0, PAGE_SIZE), more: rows.length > PAGE_SIZE };
}

export async function commentsOpen() {
  const rows = await call<{ comments_open: boolean }[]>("settings?select=comments_open");
  return rows[0]?.comments_open ?? false;
}

export async function postComment(chapter: string, token: string, message: string) {
  const rows = await call<Comment[]>("rpc/post_comment", { chapter, token, message });
  return rows[0];
}

export const deleteMyComment = (comment: string, token: string) =>
  call<boolean>("rpc/delete_my_comment", { comment, token });
