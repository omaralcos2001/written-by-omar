"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { chapterPath } from "@/lib/format";

/** Offers to pick up where this visitor left off on this device. */
export function StartReading({ slug, numbers }: { slug: string; numbers: number[] }) {
  const [last, setLast] = useState<number | null>(null);
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(`place:${slug}`));
      if (saved !== numbers[0] && numbers.includes(saved)) setLast(saved);
    } catch {}
  }, [slug, numbers]);

  return (
    <p className="start">
      <Link className="button" href={chapterPath(slug, last ?? numbers[0])}>
        {last ? `Continue with chapter ${last}` : "Start reading"}
      </Link>
      {last && <Link href={chapterPath(slug, numbers[0])}>Start from the beginning</Link>}
    </p>
  );
}
