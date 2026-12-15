import sanitizeHtml from "sanitize-html";
import type { JSONContent } from "@tiptap/core";

const imagePath = /^\/api\/v1\/public\/media\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/;
const allowedColor = [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d.,% /]+\)$/i];

export function sanitizeDocumentHtml(html: string, publicOrigin?: string) {
  return sanitizeHtml(html, {
    allowedTags: ["p", "h1", "h2", "h3", "strong", "em", "u", "s", "mark", "ol", "ul", "li", "blockquote", "pre", "code", "hr", "table", "thead", "tbody", "tr", "th", "td", "a", "img", "br", "div", "span"],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
      ol: ["start"],
      "*": [{ name: "dir", values: ["rtl", "ltr", "auto"] }, "style"],
    },
    allowedStyles: {
      "*": {
        color: allowedColor,
        "background-color": allowedColor,
        "text-align": [/^(left|right|center|justify)$/],
        direction: [/^(rtl|ltr)$/],
      },
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    allowProtocolRelative: false,
    transformTags: {
      a: (_tag, { href, target }) => ({
        tagName: "a",
        attribs: {
          ...(href && /^(?:https?:\/\/|mailto:)/i.test(href) ? { href } : {}),
          ...(target === "_blank" ? { target } : {}),
          rel: "noopener noreferrer",
        },
      }),
      img: (_tag, attrs) => {
        const src = attrs.src ?? "";
        if (imagePath.test(src)) {
          return { tagName: "img", attribs: { ...attrs, src: publicOrigin ? new URL(src, publicOrigin).href : src } };
        }
        return { tagName: "img", attribs: /^https?:\/\//i.test(src) ? attrs : { alt: attrs.alt ?? "" } };
      },
    },
  });
}

export function extractPlainText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  const children = (node.content ?? []).map(extractPlainText).join(node.type === "doc" ? "\n" : "");
  const isBlock = ["paragraph", "heading", "listItem", "blockquote", "codeBlock"].includes(node.type ?? "");
  return isBlock ? `${children}\n` : children;
}
