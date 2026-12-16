import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Pool } from "pg";

const schema = `
CREATE TABLE IF NOT EXISTS accounts(
 id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
 email TEXT UNIQUE, password TEXT, scope TEXT NOT NULL, profile TEXT, updated TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
 token TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), expiry TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS offers(
 id TEXT PRIMARY KEY, seller TEXT NOT NULL REFERENCES accounts(id),
 buyer TEXT NOT NULL REFERENCES accounts(id), payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_rooms(
 id TEXT PRIMARY KEY, buyer TEXT NOT NULL, supplier TEXT NOT NULL,
 created TEXT NOT NULL, updated TEXT NOT NULL,
 UNIQUE(buyer, supplier)
);
CREATE TABLE IF NOT EXISTS chat_messages(
 id TEXT PRIMARY KEY, room TEXT NOT NULL REFERENCES chat_rooms(id),
 sender TEXT NOT NULL, role TEXT NOT NULL, body TEXT NOT NULL,
 created TEXT NOT NULL, read_at TEXT NOT NULL DEFAULT '',
 simulated TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS chat_messages_room ON chat_messages(room, created);
CREATE TABLE IF NOT EXISTS deals(
 id TEXT PRIMARY KEY, room TEXT NOT NULL REFERENCES chat_rooms(id),
 buyer TEXT NOT NULL, supplier TEXT NOT NULL, status TEXT NOT NULL,
 buyer_agreed TEXT NOT NULL DEFAULT '', supplier_agreed TEXT NOT NULL DEFAULT '',
 created TEXT NOT NULL, updated TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS deals_room ON deals(room);
CREATE TABLE IF NOT EXISTS reviews(
 id TEXT PRIMARY KEY, deal TEXT NOT NULL UNIQUE REFERENCES deals(id),
 room TEXT NOT NULL, buyer TEXT NOT NULL, supplier TEXT NOT NULL,
 counterpart TEXT NOT NULL, rating INTEGER NOT NULL, body TEXT NOT NULL,
 created TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS reviews_supplier ON reviews(supplier);
`;
type Row = Record<string, string>;
export type Query = (sql: string, ...params: string[]) => Promise<Row[]>;
async function initialize() {
  if (process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await pool.query(schema);
    return async function run<T>(fn: (q: Query) => Promise<T>) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        // Serialize workspace operations across app instances for this small shared dataset.
        await client.query("SELECT pg_advisory_xact_lock(2871521)");
        const result = await fn(async (sql, ...args) => {
          let i = 0;
          return (
            await client.query(
              sql.replace(/\?/g, () => "$" + ++i),
              args,
            )
          ).rows;
        });
        await client.query("COMMIT");
        return result;
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
    };
  }
  const folder = join(process.env.LOCALAPPDATA || homedir(), "EXPORTARA");
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(folder, "workspace.sqlite"));
  db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;" + schema);
  let queue = Promise.resolve();
  return function run<T>(fn: (q: Query) => Promise<T>) {
    const task = queue.then(async () => {
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = await fn(
          async (sql, ...args) => db.prepare(sql).all(...args) as Row[],
        );
        db.exec("COMMIT");
        return result;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    });
    queue = task.then(
      () => {},
      () => {},
    );
    return task;
  };
}
const shared = globalThis as typeof globalThis & {
  exportStore?: ReturnType<typeof initialize>;
};
export async function transaction<T>(fn: (q: Query) => Promise<T>) {
  const run = await (shared.exportStore ??= initialize().catch((e) => {
    shared.exportStore = undefined;
    throw e;
  }));
  return run(fn);
}
