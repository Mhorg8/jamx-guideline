import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import { extensions as coreExtensions } from "@tiptap/core";

export const extensions = [
  coreExtensions.TextDirection,
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
  TextStyleKit,
  Highlight.configure({ multicolor: true }),
  TextAlign.configure({ types: ["paragraph", "heading"] }),
  TableKit,
  Image,
];
