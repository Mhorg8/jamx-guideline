import { z } from "zod";
import type { JSONContent } from "@tiptap/core";
import { normalizeRoutePath } from "./utils/route-path";

export const routePath = z.string().max(1500).transform((value, context) => {
  try {
    return normalizeRoutePath(value);
  } catch {
    context.addIssue({ code: "custom", message: "Invalid route path" });
    return z.NEVER;
  }
});

export const id = z.uuid();
export const documentKey = z.string().trim().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const status = z.enum(["draft", "published", "archived"]);
const attributes = z.record(z.string(), z.union([z.string().max(4096), z.number(), z.boolean(), z.null(), z.array(z.number()).max(100)]));
function richNode(depth: number): z.ZodType<JSONContent> {
  return z.strictObject({
    type: z.string().max(40),
    text: z.string().optional(),
    attrs: attributes.optional(),
    marks: z.array(z.strictObject({ type: z.string().max(40), attrs: attributes.optional() })).max(20).optional(),
    content: depth ? z.array(z.lazy(() => richNode(depth - 1))).max(5000).optional() : z.never().optional(),
  });
}
const routeFields = z.strictObject({
  path: routePath,
  displayName: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000),
});
export const routeInput = routeFields.extend({ description: routeFields.shape.description.default("") });
export const routePatch = routeFields.partial().refine((value) => Object.keys(value).length > 0);

const documentFields = z.strictObject({
  reviewOwner: z.string().trim().max(120).optional(),
  reviewDueOn: z.iso.date().nullable().optional(),
  routeId: id,
  documentKey,
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000),
  contentJson: z.strictObject({ type: z.literal("doc"), content: z.array(richNode(24)).max(5000).optional() }),
  sortOrder: z.number().int().min(-100000).max(100000),
});
export const documentInput = documentFields.extend({
  description: documentFields.shape.description.default(""),
  sortOrder: documentFields.shape.sortOrder.default(0),
});
export const documentPatch = documentFields.partial()
  .extend({ revision: z.number().int().positive() })
  .refine((value) => Object.keys(value).length > 1, "Provide at least one editable field");
export const listQuery = z.object({
  route: routePath.optional(),
  search: z.string().trim().max(200).default(""),
  status: status.optional(),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["updatedAt", "createdAt", "title", "sortOrder"]).default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
