import Image from "next/image";
import { imageUrl } from "@/lib/env";
import { bookColor } from "@/lib/format";

type Props = {
  book: { title: string; color: string; cover_path: string | null };
  sizes: string;
  priority?: boolean;
};

/** The uploaded cover, or a plain typeset one in the book's colour. */
export function Cover({ book, sizes, priority }: Props) {
  if (book.cover_path) {
    return (
      <span className="cover">
        <Image src={imageUrl(book.cover_path)} alt={`Cover of ${book.title}`} fill sizes={sizes} priority={priority} />
      </span>
    );
  }
  const c = bookColor(book.color);
  return (
    <span className="cover cover-plain" style={{ backgroundColor: c.bg, color: c.fg }} aria-hidden="true">
      <span className="cover-title">{book.title}</span>
      <span className="cover-author">Omar</span>
    </span>
  );
}
