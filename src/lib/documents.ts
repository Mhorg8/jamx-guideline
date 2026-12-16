import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { generateHTML } from "@tiptap/html/server";
import { getSchema } from "@tiptap/core";
import type { z } from "zod";
import { db } from "./db";
import { documents, documentFeedback, documentationRoutes as routes } from "./db/schema";
import { AppError } from "./errors";
import { extensions } from "./editor-extensions";
import { readDocumentBody, writeDocumentBody } from "./document-storage";
import { extractPlainText, sanitizeDocumentHtml } from "./content";
import type { documentInput, documentPatch, listQuery, routeInput } from "./validation";

const now = () => new Date().toISOString();
const missing = (kind: "ROUTE" | "DOCUMENT") => new AppError(`${kind}_NOT_FOUND`, `${kind.toLowerCase()} not found`, 404);
const summary = {
  id: documents.id, routeId: documents.routeId, routePath: routes.path,
  documentKey: documents.documentKey, title: documents.title, description: documents.description,
  status: documents.status, sortOrder: documents.sortOrder, updatedAt: documents.updatedAt,
  publishedAt: documents.publishedAt,
};
const { id, routePath, documentKey, title, description, updatedAt, publishedAt } = summary;
const publicFields = { id, routePath, documentKey, title, description, updatedAt, publishedAt };
const adminSummary = { ...summary, reviewOwner: documents.reviewOwner, reviewDueOn: documents.reviewDueOn };
const editorSchema = getSchema(extensions);

function write<T>(action: () => T): T {
  try {
    return action();
  } catch (error) {
    const code = (error as { code?: string } | null)?.code;
    if (code === "SQLITE_CONSTRAINT_UNIQUE") throw new AppError("DUPLICATE", "Route or document key already exists", 409);
    if (code === "SQLITE_CONSTRAINT_FOREIGNKEY" || code === "SQLITE_CONSTRAINT_TRIGGER") {
      throw new AppError("ROUTE_IN_USE", "Move or delete associated documents first", 409);
    }
    throw error;
  }
}

export function listRoutes() {
  return db.select().from(routes).orderBy(asc(routes.path)).all();
}

export function createRoute(input: z.output<typeof routeInput>) {
  const timestamp = now();
  return write(() => db.insert(routes).values({ ...input, id: randomUUID(), createdAt: timestamp, updatedAt: timestamp }).returning().get());
}

export function registerRoute(input: Pick<z.output<typeof routeInput>, "path" | "displayName">) {
  return db.transaction((transaction) => {
    const timestamp = now();
    const created = transaction.insert(routes).values({
      ...input, id: randomUUID(), createdAt: timestamp, updatedAt: timestamp,
    }).onConflictDoNothing({ target: routes.path }).returning().get();
    if (created) return created;
    const existing = transaction.select().from(routes).where(eq(routes.path, input.path)).get();
    if (!existing) throw missing("ROUTE");
    return existing;
  });
}

export function updateRoute(id: string, input: Partial<z.output<typeof routeInput>>) {
  const row = write(() => db.update(routes).set({ ...input, updatedAt: now() }).where(eq(routes.id, id)).returning().get());
  if (!row) throw missing("ROUTE");
  return row;
}

export function deleteRoute(id: string) {
  if (!write(() => db.delete(routes).where(eq(routes.id, id)).run()).changes) throw missing("ROUTE");
}

export function render(content: z.output<typeof documentInput>["contentJson"]) {
  try {
    editorSchema.nodeFromJSON(content).check();
    return {
      contentJson: JSON.stringify(content),
      contentHtml: sanitizeDocumentHtml(generateHTML(content, extensions)),
      plainText: extractPlainText(content).trim(),
    };
  } catch {
    throw new AppError("INVALID_CONTENT", "Invalid rich text document", 422);
  }
}

export function createDocument(input: z.output<typeof documentInput>) {
  if (!db.select({ id: routes.id }).from(routes).where(eq(routes.id, input.routeId)).get()) throw missing("ROUTE");
  const timestamp = now();
  const { contentJson, ...metadata } = input;
  const row = write(() => db.insert(documents).values({ ...metadata, ...persistContent(contentJson), id: randomUUID(), createdAt: timestamp, updatedAt: timestamp }).returning().get());
  return hydrate(row);
}

function persistContent(content: z.output<typeof documentInput>["contentJson"]) {
  const { plainText, ...body } = render(content);
  let contentRef;
  try {
    contentRef = writeDocumentBody(body);
  } catch (error) {
    if (error instanceof RangeError) throw new AppError("CONTENT_TOO_LARGE", "Document body exceeds the storage limit", 422);
    throw error;
  }
  return { contentRef, plainText, contentHtml: "", contentJson: "" };
}

function hydrate(row: typeof documents.$inferSelect) {
  const { contentRef, ...metadata } = row;
  return { ...metadata, ...readDocumentBody({ ...metadata, contentRef }) };
}

export function getDocument(id: string) {
  const row = db.select().from(documents).where(eq(documents.id, id)).get();
  if (!row) throw missing("DOCUMENT");
  return hydrate(row);
}

export function updateDocument(id: string, input: z.output<typeof documentPatch>) {
  const { revision, contentJson, ...metadata } = input;
  if (metadata.routeId && !db.select({ id: routes.id }).from(routes).where(eq(routes.id, metadata.routeId)).get()) throw missing("ROUTE");
  const row = write(() => db.update(documents).set({
    ...metadata, ...(contentJson ? persistContent(contentJson) : {}), updatedAt: now(), revision: revision + 1,
  }).where(and(eq(documents.id, id), eq(documents.revision, revision))).returning().get());
  if (row) return hydrate(row);
  getDocument(id);
  throw new AppError("REVISION_CONFLICT", "The document changed. Reload before saving.", 409);
}

export function transitionDocument(id: string, status: "published" | "archived") {
  const timestamp = now();
  const row = db.update(documents).set({
    status, updatedAt: timestamp, revision: sql`${documents.revision} + 1`,
    ...(status === "published" ? { publishedAt: timestamp } : {}),
  }).where(eq(documents.id, id)).returning().get();
  if (!row) throw missing("DOCUMENT");
  return hydrate(row);
}

export function deleteDocument(id: string) {
  if (!db.delete(documents).where(eq(documents.id, id)).run().changes) throw missing("DOCUMENT");
}

export function listDocuments(query: z.output<typeof listQuery>) {
  const search = query.search;
  const matches = !search ? undefined : [...search].length >= 3
    ? sql`documents.rowid IN (SELECT rowid FROM document_search WHERE document_search MATCH ${'"' + search.replaceAll('"', '""') + '"'})`
    : sql`instr(lower(${documents.title} || ' ' || ${documents.documentKey} || ' ' || ${documents.description} || ' ' || ${documents.plainText}), lower(${search})) > 0`;
  const where = and(
    query.route ? eq(routes.path, query.route) : undefined,
    query.status ? eq(documents.status, query.status) : undefined,
    matches,
  );
  return db.transaction((transaction) => {
    const items = transaction.select(adminSummary).from(documents).innerJoin(routes, eq(routes.id, documents.routeId))
      .where(where).orderBy((query.sortOrder === "asc" ? asc : desc)(documents[query.sortBy]), asc(documents.id))
      .limit(query.pageSize).offset((query.page - 1) * query.pageSize).all();
    const { total } = transaction.select({ total: count() }).from(documents).innerJoin(routes, eq(routes.id, documents.routeId)).where(where).get()!;
    return { items, pagination: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) } };
  });
}

export function recordDocumentFeedback(path: string, key: string, responseId: string, helpful: boolean) {
  db.transaction((transaction) => {
    const row = transaction.select({ id: documents.id }).from(documents)
      .innerJoin(routes, eq(routes.id, documents.routeId))
      .where(and(eq(routes.path, path), eq(documents.documentKey, key), eq(documents.status, "published"))).get();
    if (!row) throw missing("DOCUMENT");
    transaction.insert(documentFeedback).values({ documentId: row.id, responseId, helpful })
      .onConflictDoUpdate({ target: [documentFeedback.documentId, documentFeedback.responseId], set: { helpful } }).run();
  });
}

export function countDocumentFeedback(id: string) {
  const rows = db.select({ helpful: documentFeedback.helpful, total: count() }).from(documentFeedback)
    .where(eq(documentFeedback.documentId, id)).groupBy(documentFeedback.helpful).all();
  return {
    helpful: rows.find((row) => row.helpful)?.total ?? 0,
    unhelpful: rows.find((row) => !row.helpful)?.total ?? 0,
  };
}

export function publishedDocuments(path: string) {
  if (!db.select({ id: routes.id }).from(routes).where(eq(routes.path, path)).get()) throw missing("ROUTE");
  return db.select(publicFields).from(documents).innerJoin(routes, eq(routes.id, documents.routeId))
    .where(and(eq(routes.path, path), eq(documents.status, "published")))
    .orderBy(asc(documents.sortOrder), asc(documents.documentKey)).all();
}

export function publishedDocument(path: string, key: string) {
  const row = db.select({ ...publicFields, contentRef: documents.contentRef, contentJson: documents.contentJson, contentHtml: documents.contentHtml }).from(documents).innerJoin(routes, eq(routes.id, documents.routeId))
    .where(and(eq(routes.path, path), eq(documents.documentKey, key), eq(documents.status, "published"))).get();
  if (!row) throw missing("DOCUMENT");
  const { contentRef, contentJson, contentHtml, ...metadata } = row;
  return { ...metadata, contentHtml: readDocumentBody({ contentRef, contentJson, contentHtml }).contentHtml };
}
