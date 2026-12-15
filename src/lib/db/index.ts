import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const globalDb = globalThis as unknown as { __dochubSqlite?: Database.Database };
function createClient() {
  const configured = process.env.DATABASE_URL ?? "./data/dochub.db";
  const filename = path.resolve(/* turbopackIgnore: true */ process.cwd(), configured.replace(/^file:/, ""));
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const client = new Database(filename);
  client.pragma("foreign_keys = ON"); client.pragma("journal_mode = WAL"); client.pragma("busy_timeout = 5000");
  return client;
}
export const sqlite = globalDb.__dochubSqlite ?? createClient();
if (process.env.NODE_ENV !== "production") globalDb.__dochubSqlite = sqlite;
export const db = drizzle(sqlite, { schema });
