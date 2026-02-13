import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

const DB_PATH = process.env.DATABASE_PATH || "./data/bgm.db";
const MIGRATIONS_DIR = path.resolve(process.cwd(), "src/lib/db/migrations");

function run() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const applied = new Set(
    db.prepare("SELECT filename FROM _migrations").all().map((r: any) => r.filename)
  );

  const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
  let count = 0;

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`  ✓ ${file} (already applied)`);
      continue;
    }
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf-8");
    console.log(`  → Applying ${file}...`);
    db.exec("BEGIN");
    try {
      db.exec(sql);
      db.prepare("INSERT INTO _migrations (filename) VALUES (?)").run(file);
      db.exec("COMMIT");
      count++;
      console.log(`  ✓ ${file} applied`);
    } catch (err) {
      db.exec("ROLLBACK");
      console.error(`  ✗ ${file} failed:`, err);
      process.exit(1);
    }
  }

  console.log(count > 0 ? `\n  ${count} migration(s) applied.` : "\n  Database is up to date.");
  db.close();
}

console.log("Basketball GM Media — Running migrations\n");
run();
