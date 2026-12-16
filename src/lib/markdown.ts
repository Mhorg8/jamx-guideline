import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { sanitizeDocumentHtml } from "./content";

const converter = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-" });
converter.use(gfm);

// GFM requires a heading row. Promote the first row of headerless editor tables.
converter.addRule("headerlessTable", {
  filter(node) {
    if (node.nodeName !== "TABLE") return false;
    const first = (node as HTMLTableElement).rows[0];
    return !!first?.cells.length && first.parentElement?.nodeName !== "THEAD" &&
      Array.from(first.cells).some((cell) => cell.nodeName !== "TH");
  },
  replacement(content, node) {
    const firstRow = (node as HTMLTableElement).rows[0];
    const [header, ...rows] = content.trim().split("\n");
    const separator = `| ${Array.from(firstRow.cells, () => "---").join(" | ")} |`;
    return "\n\n" + [header, separator, ...rows].join("\n") + "\n\n";
  },
});

converter.addRule("markdownTableCell", {
  filter: ["th", "td"],
  replacement(content, node) {
    const prefix = node.previousElementSibling ? " " : "| ";
    return `${prefix}${content.trim().replace(/\s*\n\s*/g, " ").replace(/(?<!\\)\|/g, "\\|")} |`;
  },
});

export function documentMarkdown(html: string, publicOrigin: string) {
  return converter.turndown(sanitizeDocumentHtml(html, publicOrigin));
}
