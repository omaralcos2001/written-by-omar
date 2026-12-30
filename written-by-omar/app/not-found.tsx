import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="message">
      <h1>This page isn’t here</h1>
      <p>The book or chapter may have moved, or it may not be published yet.</p>
      <Link className="button" href="/library">Browse the library</Link>
    </main>
  );
}
