import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db, sqlite } from "../src/lib/db";
import { documents } from "../src/lib/db/schema";
import { and, eq, isNull } from "drizzle-orm";
import { writeDocumentBody } from "../src/lib/document-storage";

try {
  migrate(db, { migrationsFolder: "./drizzle" });
  let rows;
  do {
    rows = db.select({ id: documents.id, revision: documents.revision, contentJson: documents.contentJson, contentHtml: documents.contentHtml })
      .from(documents).where(isNull(documents.contentRef)).limit(50).all();
    for (const { id, revision, ...body } of rows) {
      db.update(documents).set({ contentRef: writeDocumentBody(body), contentJson: "", contentHtml: "" })
        .where(and(eq(documents.id, id), eq(documents.revision, revision), isNull(documents.contentRef))).run();
    }
  } while (rows.length);
} finally {
  sqlite.close();
}
