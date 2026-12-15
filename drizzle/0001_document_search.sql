CREATE VIRTUAL TABLE document_search USING fts5(body, tokenize='trigram');
--> statement-breakpoint
INSERT INTO document_search(rowid, body)
SELECT rowid, title || ' ' || document_key || ' ' || description || ' ' || plain_text FROM documents;
--> statement-breakpoint
CREATE TRIGGER documents_search_insert AFTER INSERT ON documents BEGIN
  INSERT INTO document_search(rowid, body)
  VALUES (new.rowid, new.title || ' ' || new.document_key || ' ' || new.description || ' ' || new.plain_text);
END;
--> statement-breakpoint
CREATE TRIGGER documents_search_update AFTER UPDATE OF title, document_key, description, plain_text ON documents BEGIN
  UPDATE document_search SET body = new.title || ' ' || new.document_key || ' ' || new.description || ' ' || new.plain_text
  WHERE rowid = new.rowid;
END;
--> statement-breakpoint
CREATE TRIGGER documents_search_delete AFTER DELETE ON documents BEGIN
  DELETE FROM document_search WHERE rowid = old.rowid;
END;
