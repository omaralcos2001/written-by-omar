"use client";
import { useEffect, useState } from "react";

const PAGES = [
  ["", "Light"],
  ["sepia", "Sepia"],
  ["night", "Night"],
] as const;

export function ReaderSettings({ slug, number }: { slug: string | null; number: number }) {
  const [size, setSize] = useState(2);
  const [page, setPage] = useState("");

  useEffect(() => {
    try {
      setSize(Number(localStorage.getItem("reader:size")) || 2);
      setPage(localStorage.getItem("reader:page") ?? "");
      if (slug) localStorage.setItem(`place:${slug}`, String(number));
    } catch {}
  }, [slug, number]);

  function save(newSize: number, newPage: string) {
    setSize(newSize);
    setPage(newPage);
    document.documentElement.dataset.size = String(newSize);
    document.documentElement.dataset.page = newPage;
    try {
      localStorage.setItem("reader:size", String(newSize));
      localStorage.setItem("reader:page", newPage);
    } catch {}
  }

  return (
    <div className="reader-tools">
      <button onClick={() => save(size - 1, page)} disabled={size <= 1} aria-label="Smaller text">
        <span style={{ fontSize: "0.8em" }}>A</span>
      </button>
      <button onClick={() => save(size + 1, page)} disabled={size >= 5} aria-label="Larger text">
        <span style={{ fontSize: "1.2em" }}>A</span>
      </button>
      <select value={page} onChange={(e) => save(size, e.target.value)} aria-label="Page colour">
        {PAGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
  );
}
