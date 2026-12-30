import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

/** Acts as whoever is signed in, so the database rules apply to every request. */
export async function serverClient() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Pages can't set cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** The signed-in administrator, or null. Verified with Supabase, not just read from the cookie. */
export const getAdmin = cache(async () => {
  const db = await serverClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const { data: isAdmin } = await db.rpc("is_admin");
  return isAdmin === true ? { db, user: data.user } : null;
});

/** Call first in every private page and action. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin");
  return admin;
}
