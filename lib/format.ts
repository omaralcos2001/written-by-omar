import type { ChapterSummary } from "./types";

export const COLORS = {
  brick: { label: "Brick", bg: "#C2452D", fg: "#FFFFFF" },
  marigold: { label: "Marigold", bg: "#F2B530", fg: "#16206B" },
  leaf: { label: "Leaf", bg: "#23704B", fg: "#FFFFFF" },
  sky: { label: "Sky", bg: "#8DBDEB", fg: "#16206B" },
  plum: { label: "Plum", bg: "#6B2D5C", fg: "#FFFFFF" },
  rose: { label: "Rose", bg: "#EBA3B6", fg: "#16206B" },
  slate: { label: "Slate", bg: "#4A566E", fg: "#FFFFFF" },
  ink: { label: "Ink", bg: "#1B2A9B", fg: "#FFFFFF" },
} as const;

export function bookColor(name: string) {
  return COLORS[name as keyof typeof COLORS] ?? COLORS.brick;
}

export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

export const totalWords = (chapters: ChapterSummary[]) =>
  chapters.reduce((sum, c) => sum + c.word_count, 0);

export function readingTime(words: number) {
  const minutes = Math.max(1, Math.round(words / 230));
  if (minutes < 60) return `${minutes} min read`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} hr ${rest} min read` : `${hours} hr read`;
}

export const chapterName = (c: { number: number; title: string }) =>
  c.title ? `Chapter ${c.number}: ${c.title}` : `Chapter ${c.number}`;

export const chapterPath = (slug: string, number: number) => `/read/${slug}/chapter-${number}`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

export const plural = (n: number, word: string) =>
  `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;
