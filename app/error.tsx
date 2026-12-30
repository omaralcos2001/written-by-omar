"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="message">
      <h1>The page didn’t load</h1>
      <p>The library couldn’t be reached. Wait a moment, then try again.</p>
      <button className="button" onClick={reset}>Try again</button>
    </main>
  );
}
