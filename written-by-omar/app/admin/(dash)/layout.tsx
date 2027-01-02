import Link from "next/link";
import { isConfigured } from "@/lib/env";
import { getAdmin } from "@/lib/supabase-server";
import { LoginForm } from "@/components/admin/LoginForm";
import { signOut } from "../actions";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  if (!isConfigured) {
    return (
      <main className="message">
        <h1>Connect the database first</h1>
        <p>The Supabase settings are missing. Add them in Vercel under Environment Variables, then redeploy. README.md has the steps.</p>
      </main>
    );
  }
  if (!(await getAdmin())) return <LoginForm />;
  return (
    <div className="admin">
      <header className="admin-bar">
        <nav aria-label="Admin">
          <Link href="/admin">Books</Link>
          <Link href="/admin/comments">Comments</Link>
          <Link href="/admin/settings">Home and About</Link>
          <Link href="/admin/resume">Resume</Link>
          <Link href="/admin/password">Password</Link>
        </nav>
        <div>
          <a href="/" target="_blank">View site</a>
          <form action={signOut}><button className="link">Sign out</button></form>
        </div>
      </header>
      <main className="admin-main">{children}</main>
    </div>
  );
}
