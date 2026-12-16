import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const documentationRoutes = sqliteTable("documentation_routes", {
  id: text("id").primaryKey(), path: text("path").notNull(), displayName: text("display_name").notNull(), description: text("description").notNull().default(""), createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
}, (table) => [uniqueIndex("routes_path_uq").on(table.path), index("routes_updated_idx").on(table.updatedAt)]);

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(), routeId: text("route_id").notNull().references(() => documentationRoutes.id, { onDelete: "restrict", onUpdate: "cascade" }), documentKey: text("document_key").notNull(), title: text("title").notNull(), description: text("description").notNull().default(""), contentJson: text("content_json").notNull(), contentHtml: text("content_html").notNull(), plainText: text("plain_text").notNull(), status: text("status", { enum: ["draft", "published", "archived"] }).notNull().default("draft"), sortOrder: integer("sort_order").notNull().default(0), revision: integer("revision").notNull().default(1), createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(), publishedAt: text("published_at"),
  contentRef: text("content_ref"),
  reviewOwner: text("review_owner").notNull().default(""),
  reviewDueOn: text("review_due_on"),
}, (table) => [uniqueIndex("documents_route_key_uq").on(table.routeId, table.documentKey), index("documents_route_idx").on(table.routeId), index("documents_status_idx").on(table.status), index("documents_order_idx").on(table.routeId, table.status, table.sortOrder), index("documents_updated_idx").on(table.updatedAt)]);

export const documentFeedback = sqliteTable("document_feedback", {
  documentId: text("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  responseId: text("response_id").notNull(),
  helpful: integer("helpful", { mode: "boolean" }).notNull(),
}, (table) => [uniqueIndex("document_feedback_response_uq").on(table.documentId, table.responseId)]);

export type DocumentationRoute = typeof documentationRoutes.$inferSelect;
export type DocumentRecord = typeof documents.$inferSelect;
export type DocumentStatus = DocumentRecord["status"];
