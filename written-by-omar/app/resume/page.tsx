import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResumeView } from "@/components/ResumeView";
import { excerpt } from "@/lib/html";
import { getResume } from "@/lib/public-data";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const r = await getResume();
  if (!r) return {};
  const title = [r.name, r.headline].filter(Boolean).join(", ");
  const description = excerpt(r.summary.replace(/\s+/g, " ")) || `Resume of ${r.name}.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/resume" },
    openGraph: { type: "profile", title, description, url: "/resume" },
    // Kept quiet on purpose: for people who have the link, not for search engines.
    robots: { index: false, follow: false },
  };
}

export default async function ResumePage() {
  const resume = await getResume();
  if (!resume) notFound();
  return <ResumeView resume={resume} back={{ href: "/", label: "Written by Omar" }} />;
}
