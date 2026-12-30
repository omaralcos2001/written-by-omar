export type Settings = {
  tagline: string;
  about_html: string;
  photo_path: string | null;
  email: string;
  links: { label: string; url: string }[];
};

export type ChapterSummary = {
  id: string;
  number: number;
  title: string;
  word_count: number;
  published: boolean;
  published_at: string | null;
};

export type Book = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  genre: string;
  status: "ongoing" | "complete";
  color: string;
  cover_path: string | null;
  published: boolean;
  published_at: string | null;
  updated_at: string;
  chapters: ChapterSummary[];
};

export type Chapter = ChapterSummary & {
  book_id: string;
  content_html: string;
  updated_at: string;
};
