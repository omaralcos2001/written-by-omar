"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bookColor, plural } from "@/lib/format";

export type ShelfBook = { slug: string; title: string; color: string; words: number; chapters: number };

const CLOTHS = [
  ["peacock", "Peacock"],
  ["oxblood", "Oxblood"],
  ["midnight", "Midnight"],
  ["plum", "Plum"],
] as const;

// Untitled books that stand on the shelf until the first real one is published.
const BLANKS = [
  ["brick", 62, 88], ["marigold", 44, 76], ["sky", 78, 94], ["rose", 50, 82],
  ["leaf", 66, 72], ["plum", 40, 90], ["marigold", 72, 80],
  ["brick", 48, 92], ["sky", 56, 78], ["slate", 84, 86], ["rose", 42, 74], ["leaf", 60, 90],
] as const;

export function Hero({ tagline, books }: { tagline: string; books: ShelfBook[] }) {
  const root = useRef<HTMLElement>(null);
  const [cloth, setCloth] = useState("peacock");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cloth");
      if (CLOTHS.some(([key]) => key === saved)) {
        setCloth(saved!);
        document.documentElement.dataset.cloth = saved!;
      }
    } catch {}
  }, []);

  // Light follows the pointer across the foil, and nearby books rise and lean away.
  useEffect(() => {
    const el = root.current!;
    const title = el.querySelector<HTMLElement>("h1")!;
    const shelf = el.querySelector<HTMLElement>(".shelf")!;
    const spines = [...el.querySelectorAll<HTMLElement>(".spine")];
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const settle = () => spines.forEach((s) => s.style.removeProperty("transform"));
    const move = (e: PointerEvent) => {
      if (still.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const t = title.getBoundingClientRect();
        title.style.setProperty("--x", `${e.clientX - t.left}px`);
        title.style.setProperty("--y", `${e.clientY - t.top}px`);
        if (e.clientY < shelf.getBoundingClientRect().top - 40) return settle();
        // Measure the list items: they stay put while the spines inside them move.
        const middles = spines.map((s) => {
          const r = s.parentElement!.getBoundingClientRect();
          return r.left + r.width / 2;
        });
        spines.forEach((s, i) => {
          const gap = middles[i] - e.clientX;
          const near = Math.max(0, 1 - Math.abs(gap) / 190);
          const lean = Math.max(-1, Math.min(1, gap / 70)) * near * 5;
          s.style.transform = `translateY(${16 - near * near * 34}px) rotate(${lean}deg)`;
        });
      });
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      settle();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [books]);

  function choose(key: string) {
    setCloth(key);
    document.documentElement.dataset.cloth = key;
    try {
      localStorage.setItem("cloth", key);
    } catch {}
  }

  return (
    <section className="hero" ref={root}>
      <div className="hero-words">
        <h1>Written by Omar</h1>
        <p>{tagline}</p>
        <fieldset className="cloths">
          <legend>Choose the cover</legend>
          {CLOTHS.map(([key, label]) => (
            <label key={key} data-cloth={key} title={label}>
              <input type="radio" name="cloth" checked={cloth === key} onChange={() => choose(key)} />
              <span className="visually-hidden">{label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      {books.length > 0 ? (
        <nav className="shelf" aria-label="Books on the shelf">
          <ul>
            {books.map((b) => {
              const c = bookColor(b.color);
              // Thickness follows the book's length, so the shelf grows with the writing.
              const width = Math.round(Math.min(136, 62 + Math.sqrt(b.words) * 0.26));
              const height = 74 + ((b.title.length * 7) % 5) * 6;
              return (
                <li key={b.slug} style={{ height: `${height}%` }}>
                  <Link href={`/book/${b.slug}`} className="spine" style={{ width, backgroundColor: c.bg, color: c.fg }}
                    title={`${b.title}, ${plural(b.chapters, "chapter")}`}>
                    <span className="spine-title">{b.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : (
        <div className="shelf">
          <ul aria-hidden="true">
            {BLANKS.map(([color, width, height], i) => (
              <li key={i} style={{ height: `${height}%` }}>
                <span className="spine" style={{ width, backgroundColor: bookColor(color).bg }} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="board">{books.length === 0 && <p>The first book is being written. Come back soon.</p>}</div>
    </section>
  );
}
