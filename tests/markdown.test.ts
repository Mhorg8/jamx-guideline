import { expect, test } from "vitest";
import { documentMarkdown } from "../src/lib/markdown";

test("converts rich content to Markdown and resolves hosted images", () => {
  const markdown = documentMarkdown(
    '<h2>راهنما</h2><table><tr><td>الف | ب</td><td>عنوان</td></tr><tr><td>۱</td><td>۲</td></tr></table><img src="/api/v1/public/media/9b7daf7f-4ec8-42cc-97f6-4838543e5b12.png" alt="نمونه">',
    "https://guidline.jaamxdev.ir",
  );
  expect(markdown).toContain("## راهنما");
  expect(markdown).toContain("| --- | --- |");
  expect(markdown).toContain("الف \\| ب");
  expect(markdown).toContain("![نمونه](https://guidline.jaamxdev.ir/api/v1/public/media/");
  expect(markdown).not.toContain("<table");
});
