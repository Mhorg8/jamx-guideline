"use client";

import "@mantine/core/styles.layer.css";
import "@mantine/tiptap/styles.layer.css";
import { DirectionProvider, MantineProvider, createTheme } from "@mantine/core";
import { getUploadImageExtension, RichTextEditor, type RichTextEditorLabels } from "@mantine/tiptap";
import { useEditor } from "@tiptap/react";
import Image from "@tiptap/extension-image";
import type { JSONContent } from "@tiptap/core";
import { ArrowLeftToLine, ArrowRightToLine } from "lucide-react";
import { useState } from "react";
import { extensions } from "@/src/lib/editor-extensions";

const theme = createTheme({
  fontFamily: "var(--font-iran-yekan), Tahoma, sans-serif",
  primaryColor: "jamx",
  colors: { jamx: ["#faf5fc", "#f5ebfa", "#e5cef2", "#d4b2eb", "#ad7fdb", "#8551cd", "#7142b8", "#552e99", "#3c1d7a", "#27115c"] },
});
const labels: Partial<RichTextEditorLabels> = {
  boldControlLabel: "ضخیم", italicControlLabel: "مورب", underlineControlLabel: "زیرخط",
  strikeControlLabel: "خط‌خورده", h1ControlLabel: "تیتر ۱", h2ControlLabel: "تیتر ۲", h3ControlLabel: "تیتر ۳",
  highlightControlLabel: "هایلایت", colorPickerControlLabel: "رنگ متن",
  bulletListControlLabel: "فهرست نشانه‌دار", orderedListControlLabel: "فهرست شماره‌دار",
  linkControlLabel: "پیوند", unlinkControlLabel: "حذف پیوند",
  linkEditorInputLabel: "نشانی پیوند", linkEditorInputPlaceholder: "https://example.com", linkEditorSave: "ثبت پیوند",
  linkEditorExternalLink: "باز کردن در زبانهٔ جدید", linkEditorInternalLink: "باز کردن در همین زبانه",
  undoControlLabel: "واگرد", redoControlLabel: "بازانجام",
  alignLeftControlLabel: "چپ‌چین", alignCenterControlLabel: "وسط‌چین",
  alignRightControlLabel: "راست‌چین", alignJustifyControlLabel: "تراز دوطرفه",
  blockquoteControlLabel: "نقل‌قول", codeBlockControlLabel: "بلوک کد", codeControlLabel: "کد درون‌خطی",
  hrControlLabel: "خط جداکننده", imageUploadControlLabel: "بارگذاری تصویر",
  tableInsertControlLabel: "افزودن جدول", tableInsertLabel: (columns, rows) => `${rows} سطر و ${columns} ستون`,
  tableDeleteControlLabel: "حذف جدول", tableColumnAfterControlLabel: "افزودن ستون",
  tableColumnDeleteControlLabel: "حذف ستون", tableRowAfterControlLabel: "افزودن سطر",
  tableRowDeleteControlLabel: "حذف سطر",
  colorPickerCancel: "انصراف", colorPickerClear: "پاک کردن", colorPickerPalette: "رنگ‌ها",
  colorPickerSave: "انتخاب", colorPickerColorPicker: "انتخاب رنگ",
};

async function uploadImage(file: File) {
  const response = await fetch("/api/v1/admin/uploads", {
    method: "POST", headers: { "Content-Type": file.type }, body: file,
  });
  if (!response.ok) throw new Error("Image upload failed");
  const result = await response.json();
  return { src: result.data.url as string, alt: file.name.replace(/\.[^.]+$/, "") };
}

export default function RichEditor({ initialContent, onUpdate }: {
  initialContent: JSONContent;
  onUpdate: (json: JSONContent) => void;
}) {
  const [message, setMessage] = useState("");
  const onImageUploadError = () => setMessage("بارگذاری تصویر ناموفق بود. اندازه و قالب فایل را بررسی کنید.");
  const editor = useEditor({
    extensions: [
      ...extensions.filter((extension) => extension.name !== "image"),
      getUploadImageExtension(Image, { onImageUpload: uploadImage, onImageUploadError }),
    ],
    content: initialContent,
    immediatelyRender: false,
    enableCoreExtensions: { textDirection: false },
    editorProps: { attributes: { role: "textbox", "aria-multiline": "true", "aria-label": "متن مستند", dir: "auto" } },
    onUpdate: ({ editor }) => onUpdate(editor.getJSON()),
  });

  return <MantineProvider theme={theme} forceColorScheme="light">
    <DirectionProvider initialDirection="rtl">
      <RichTextEditor editor={editor} labels={labels} onImageUpload={uploadImage} onImageUploadError={onImageUploadError}
        className="jamx-editor" aria-label="ویرایشگر مستند" withTypographyStyles={false}>
        <RichTextEditor.Toolbar>
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.Bold /><RichTextEditor.Italic /><RichTextEditor.Underline /><RichTextEditor.Strikethrough />
            <RichTextEditor.Highlight /><RichTextEditor.ColorPicker colors={["#262626", "#8551cd", "#7142b8", "#2563eb", "#115e59", "#991b1b", "#854d0e"]} />
          </RichTextEditor.ControlsGroup>
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.H1 /><RichTextEditor.H2 /><RichTextEditor.H3 />
            <RichTextEditor.BulletList /><RichTextEditor.OrderedList /><RichTextEditor.Blockquote />
          </RichTextEditor.ControlsGroup>
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.Link /><RichTextEditor.Unlink /><RichTextEditor.ImageUpload accept="image/png,image/jpeg,image/webp" />
            <RichTextEditor.TableInsert /><RichTextEditor.Undo /><RichTextEditor.Redo />
          </RichTextEditor.ControlsGroup>
          <details className="editor-more">
            <summary>ابزارهای بیشتر</summary>
            <div className="editor-tools-group">
              <RichTextEditor.ControlsGroup>
                <RichTextEditor.AlignRight /><RichTextEditor.AlignCenter /><RichTextEditor.AlignLeft /><RichTextEditor.AlignJustify />
                <RichTextEditor.Control type="button" aria-label="متن راست‌به‌چپ" title="متن راست‌به‌چپ" onClick={() => editor?.chain().focus().setTextDirection("rtl").run()}><ArrowRightToLine size={16} aria-hidden /></RichTextEditor.Control>
                <RichTextEditor.Control type="button" aria-label="متن چپ‌به‌راست" title="متن چپ‌به‌راست" onClick={() => editor?.chain().focus().setTextDirection("ltr").run()}><ArrowLeftToLine size={16} aria-hidden /></RichTextEditor.Control>
              </RichTextEditor.ControlsGroup>
              <RichTextEditor.ControlsGroup><RichTextEditor.Code /><RichTextEditor.CodeBlock /><RichTextEditor.Hr /></RichTextEditor.ControlsGroup>
              <RichTextEditor.ControlsGroup>
                <RichTextEditor.TableRowAfter /><RichTextEditor.TableRowDelete />
                <RichTextEditor.TableColumnAfter /><RichTextEditor.TableColumnDelete /><RichTextEditor.TableDelete />
              </RichTextEditor.ControlsGroup>
            </div>
          </details>
        </RichTextEditor.Toolbar>
        {message && <p className="error" role="alert">{message}</p>}
        <RichTextEditor.Content className="article editor-content" />
      </RichTextEditor>
    </DirectionProvider>
  </MantineProvider>;
}
