import "server-only";
import sanitizeHtml from "sanitize-html";
import { IMAGE_BASE, SUPABASE_URL } from "./env";

/** Keep only the formatting the editor produces, and only images from our own storage. */
export function cleanHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "hr", "strong", "em", "u", "s", "h2", "h3",
      "blockquote", "ul", "ol", "li", "a", "img",
    ],
    allowedAttributes: {
      a: ["href", "rel", "target"],
      img: ["src", "alt", "width", "height", "loading", "decoding"],
      ol: ["start"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    exclusiveFilter: (frame) =>
      frame.tag === "img" && !(SUPABASE_URL && frame.attribs.src?.startsWith(IMAGE_BASE)),
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { href: attribs.href ?? "", rel: "noopener noreferrer", target: "_blank" },
      }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: "lazy", decoding: "async" },
      }),
    },
  });
}

export function htmlToText(html: string) {
  return sanitizeHtml(html.replace(/<\/(p|h2|h3|li|blockquote)>|<br\s*\/?>/g, " "), {
    allowedTags: [],
    allowedAttributes: {},
    textFilter: (t) => t.replace(/&nbsp;|\u00a0/g, " "),
  })
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export const countWords = (html: string) => {
  const text = htmlToText(html);
  return text ? text.split(" ").length : 0;
};

export function excerpt(text: string, max = 155) {
  if (text.length <= max) return text;
  return text.slice(0, max).replace(/\s+\S*$/, "") + "…";
}
