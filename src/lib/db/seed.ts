import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { ulid } from "ulid";

const DB_PATH = process.env.DATABASE_PATH || "./data/bgm.db";
const MIGRATIONS_DIR = path.resolve(process.cwd(), "src/lib/db/migrations");

// Ensure db dir exists
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Run migrations first
db.exec(`CREATE TABLE IF NOT EXISTS _migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT NOT NULL UNIQUE, applied_at TEXT NOT NULL DEFAULT (datetime('now')))`);
const applied = new Set(db.prepare("SELECT filename FROM _migrations").all().map((r: any) => r.filename));
for (const file of fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith(".sql")).sort()) {
  if (applied.has(file)) continue;
  db.exec("BEGIN");
  try {
    db.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf-8"));
    db.prepare("INSERT INTO _migrations (filename) VALUES (?)").run(file);
    db.exec("COMMIT");
  } catch (err) { db.exec("ROLLBACK"); throw err; }
}

const now = new Date().toISOString();
const leagueId = ulid();

db.prepare("INSERT INTO leagues (id, name, description, created_at, updated_at) VALUES (?,?,?,?,?)").run(leagueId, "Dynasty League", "50-year franchise sim", now, now);

const seasonId = ulid();
db.prepare("INSERT INTO seasons (id, league_id, year, created_at, updated_at) VALUES (?,?,?,?,?)").run(seasonId, leagueId, 2057, now, now);

const cpId = ulid();
db.prepare("INSERT INTO checkpoints (id, season_id, phase, label, games_played, created_at) VALUES (?,?,?,?,?,?)").run(cpId, seasonId, "REGULAR_SEASON", "41 games played", 41, now);
db.prepare("UPDATE seasons SET current_checkpoint_id = ? WHERE id = ?").run(cpId, seasonId);

db.prepare("INSERT INTO season_financial_rules (id, season_id, salary_cap, luxury_tax, first_apron, second_apron, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)").run(ulid(), seasonId, 136000000, 165000000, 178000000, 189000000, now, now);

const teams = [
  { abbrev: "BOS", name: "Celtics", region: "Boston", conf: "East" },
  { abbrev: "LAL", name: "Lakers", region: "Los Angeles", conf: "West" },
  { abbrev: "CHI", name: "Bulls", region: "Chicago", conf: "East" },
  { abbrev: "MIA", name: "Heat", region: "Miami", conf: "East" },
  { abbrev: "GSW", name: "Warriors", region: "Golden State", conf: "West" },
  { abbrev: "PHX", name: "Suns", region: "Phoenix", conf: "West" },
];

for (const t of teams) {
  const id = ulid();
  const hash = id.split("").reduce((s, c) => s + c.charCodeAt(0), 0);
  const fns = ["Mike","Sarah","Chris","Dana","Kevin","Laura","Marcus","Rachel"];
  const lns = ["Dwyer","Halpern","Cortez","McAllister","Navarro","Landon","Holloway","Rhodes"];
  const bw = `${fns[hash % fns.length]} ${lns[(hash * 7 + 13) % lns.length]}`;
  db.prepare("INSERT INTO teams (id, league_id, abbrev, name, region, conference, beat_writer_name, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)").run(id, leagueId, t.abbrev, t.name, t.region, t.conf, bw, now, now);
}

console.log(`\n✓ Seeded league "${leagueId}" with ${teams.length} teams and season 2057`);
console.log(`  Open: http://localhost:3000/league/${leagueId}\n`);
db.close();
