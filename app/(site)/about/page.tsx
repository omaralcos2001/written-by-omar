import type { Metadata } from "next";
import Image from "next/image";
import { imageUrl } from "@/lib/env";
import { cleanHtml, excerpt, htmlToText } from "@/lib/html";
import { getSettings } from "@/lib/public-data";

export const revalidate = 300;

const FALLBACK = "Omar writes stories and publishes them here, chapter by chapter, for anyone to read.";

export async function generateMetadata(): Promise<Metadata> {
  const { about_html } = await getSettings();
  return {
    title: "About",
    description: excerpt(htmlToText(about_html)) || FALLBACK,
    alternates: { canonical: "/about" },
  };
}

export default async function About() {
  const { about_html, photo_path } = await getSettings();
  return (
    <div className={photo_path ? "wrap about about-grid" : "wrap about"}>
      {photo_path && (
        <div className="about-photo">
          <Image src={imageUrl(photo_path)} alt="Omar" fill sizes="(max-width: 800px) 70vw, 360px" priority />
        </div>
      )}
      <div>
        <h1>About Omar</h1>
        {about_html ? (
          <div className="prose" dangerouslySetInnerHTML={{ __html: cleanHtml(about_html) }} />
        ) : (
          <p className="prose">{FALLBACK}</p>
        )}
      </div>
    </div>
  );
}
