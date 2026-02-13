import Papa from "papaparse";
import fs from "fs";
import type { CsvType, ParseResult } from "@/types";
import { getTeamByAbbrev, upsertTeam } from "../data/teams";
import { findOrCreatePlayer, upsertPlayerBio, upsertContract } from "../data/players";
import { upsertStanding } from "../data/standings";
import { markUploadParsed } from "../data/uploads";
import { getDb } from "../db/connection";
import { generateId } from "../id";

// ── Default column mappings for BBGM exports ──

const DEFAULT_MAPPINGS: Record<string, Record<string, string>> = {
  TEAMS: {
    Abbrev: "abbrev", Team: "name", Region: "region",
    Conference: "conference", Division: "division",
    abbrev: "abbrev", name: "name", region: "region",
    tid: "tid", cid: "conference", did: "division",
  },
  PLAYERS: {
    Name: "name", Pos: "position", Team: "teamAbbrev", Age: "age",
    Ovr: "ovr", Pot: "pot", Contract: "salary", Exp: "yearsRemaining",
    PTS: "pts", TRB: "trb", AST: "ast", STL: "stl", BLK: "blk",
    TOV: "tov", PER: "per", GP: "gp", MPG: "mpg",
    name: "name", pos: "position", team: "teamAbbrev", age: "age",
    ovr: "ovr", pot: "pot", salary: "salary",
    Height: "height", Weight: "weight", Country: "country",
    College: "college", "Draft Year": "draftYear", "Draft Pick": "draftPick",
    pid: "bbgmPid",
  },
  STANDINGS: {
    Team: "teamAbbrev", Abbrev: "teamAbbrev", W: "wins", L: "losses",
    Seed: "seed", "Conf Rank": "confRank", Streak: "streak",
    "Last 10": "last10",
    wins: "wins", losses: "losses", seed: "seed",
    abbrev: "teamAbbrev",
  },
  CONTRACTS: {
    Name: "playerName", Player: "playerName", Team: "teamAbbrev",
    Salary: "salary", "Years Remaining": "yearsRemaining",
    Contract: "salary", Exp: "yearsRemaining",
    name: "playerName", salary: "salary", team: "teamAbbrev",
  },
};

interface IngestContext {
  leagueId: string;
  seasonId: string;
  uploadId: string;
}

/**
 * Parse a CSV file and ingest its data into the database.
 */
export function parseCsv(filePath: string): Papa.ParseResult<Record<string, string>> {
  const fileContent = fs.readFileSync(filePath, "utf-8");
  return Papa.parse<Record<string, string>>(fileContent, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
}

/**
 * Apply a column mapping to transform CSV rows into canonical field names.
 */
export function applyMapping(
  rows: Record<string, string>[],
  mapping: Record<string, string>
): Record<string, string>[] {
  return rows.map((row) => {
    const mapped: Record<string, string> = {};
    for (const [csvCol, canonicalField] of Object.entries(mapping)) {
      if (row[csvCol] !== undefined && row[csvCol] !== "") {
        mapped[canonicalField] = row[csvCol];
      }
    }
    return mapped;
  });
}

/**
 * Auto-detect mapping by matching CSV headers to known column names.
 */
export function autoDetectMapping(
  csvHeaders: string[],
  csvType: CsvType
): Record<string, string> {
  const defaults = DEFAULT_MAPPINGS[csvType] || {};
  const mapping: Record<string, string> = {};

  for (const header of csvHeaders) {
    const trimmed = header.trim();
    // Exact match
    if (defaults[trimmed]) {
      mapping[trimmed] = defaults[trimmed];
      continue;
    }
    // Case-insensitive match
    const lower = trimmed.toLowerCase();
    for (const [key, val] of Object.entries(defaults)) {
      if (key.toLowerCase() === lower) {
        mapping[trimmed] = val;
        break;
      }
    }
  }

  return mapping;
}

/**
 * Main ingest function — routes to the correct handler by CSV type.
 */
export async function ingestCsv(
  csvType: CsvType,
  filePath: string,
  ctx: IngestContext,
  customMapping?: Record<string, string>
): Promise<ParseResult> {
  const parsed = parseCsv(filePath);
  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    return {
      status: "failed",
      summary: {
        rowsProcessed: 0,
        rowsSkipped: 0,
        errors: parsed.errors.map((e) => `Row ${e.row}: ${e.message}`),
      },
    };
  }

  const mapping = customMapping || autoDetectMapping(parsed.meta.fields || [], csvType);
  const rows = applyMapping(parsed.data, mapping);
  const errors: string[] = [];
  let processed = 0;
  let skipped = 0;

  try {
    switch (csvType) {
      case "TEAMS":
        ({ processed, skipped } = ingestTeams(rows, ctx, errors));
        break;
      case "PLAYERS":
        ({ processed, skipped } = ingestPlayers(rows, ctx, errors));
        break;
      case "STANDINGS":
        ({ processed, skipped } = ingestStandings(rows, ctx, errors));
        break;
      case "CONTRACTS":
        ({ processed, skipped } = ingestContracts(rows, ctx, errors));
        break;
      default:
        // Other types: store as parsed but don't process yet
        processed = rows.length;
        break;
    }
  } catch (err: any) {
    errors.push(`Fatal error during ingest: ${err.message}`);
    return { status: "failed", summary: { rowsProcessed: processed, rowsSkipped: skipped, errors } };
  }

  const status = errors.length === 0 ? "success" : skipped > 0 ? "partial" : "success";
  const summary = `Processed ${processed} rows, skipped ${skipped}`;
  markUploadParsed(ctx.uploadId, processed, summary);

  return { status, summary: { rowsProcessed: processed, rowsSkipped: skipped, errors } };
}

// ── Per-type ingest handlers ──

function ingestTeams(
  rows: Record<string, string>[],
  ctx: IngestContext,
  errors: string[]
): { processed: number; skipped: number } {
  let processed = 0;
  let skipped = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const abbrev = row.abbrev?.trim();
    const name = row.name?.trim();

    if (!abbrev || !name) {
      errors.push(`Row ${i + 1}: Missing abbrev or name`);
      skipped++;
      continue;
    }

    upsertTeam(ctx.leagueId, {
      abbrev,
      name,
      region: row.region?.trim(),
      conference: row.conference?.trim(),
      division: row.division?.trim(),
    });
    processed++;
  }

  return { processed, skipped };
}

function ingestPlayers(
  rows: Record<string, string>[],
  ctx: IngestContext,
  errors: string[]
): { processed: number; skipped: number } {
  let processed = 0;
  let skipped = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const name = row.name?.trim();
    if (!name) {
      errors.push(`Row ${i + 1}: Missing player name`);
      skipped++;
      continue;
    }

    const rawPid = row.bbgmPid;
    const bbgmPid = rawPid != null && rawPid !== "" && !isNaN(Number(rawPid))
      ? parseInt(rawPid, 10)
      : null;

    // Find or create player identity
    const player = findOrCreatePlayer(ctx.leagueId, { name, bbgmPid });

    // Resolve team
    const teamAbbrev = row.teamAbbrev?.trim();
    let teamId: string | undefined;
    if (teamAbbrev && teamAbbrev !== "FA" && teamAbbrev !== "") {
      const team = getTeamByAbbrev(ctx.leagueId, teamAbbrev);
      if (team) teamId = team.id;
    }

    // Upsert bio
    upsertPlayerBio(player.id, ctx.seasonId, {
      teamId,
      position: row.position?.trim(),
      age: row.age ? parseInt(row.age) : undefined,
      height: row.height?.trim(),
      weight: row.weight ? parseInt(row.weight) : undefined,
      country: row.country?.trim(),
      college: row.college?.trim(),
      draftYear: row.draftYear ? parseInt(row.draftYear) : undefined,
      draftPick: row.draftPick?.trim(),
      sourceUploadId: ctx.uploadId,
    });

    // Upsert contract if salary present
    const salaryStr = row.salary?.replace(/[$,MKk]/g, "").trim();
    if (salaryStr && !isNaN(Number(salaryStr))) {
      let salary = parseFloat(salaryStr);
      // Handle "M" suffix: if original had M/m and value is small, multiply
      if (row.salary && /[Mm]/.test(row.salary) && salary < 1000) {
        salary *= 1_000_000;
      }
      // Handle "K" suffix
      if (row.salary && /[Kk]/.test(row.salary) && salary < 1_000_000) {
        salary *= 1_000;
      }

      upsertContract(player.id, ctx.seasonId, {
        teamId,
        salary,
        yearsRemaining: row.yearsRemaining ? parseInt(row.yearsRemaining) : undefined,
        sourceUploadId: ctx.uploadId,
      });
    }

    // Upsert ratings if present
    const ovr = row.ovr ? parseInt(row.ovr) : null;
    const pot = row.pot ? parseInt(row.pot) : null;
    if (ovr != null || pot != null) {
      const db = getDb();
      const existingRating = db
        .prepare("SELECT id FROM player_ratings WHERE player_id = ? AND season_id = ?")
        .get(player.id, ctx.seasonId) as any;

      if (existingRating) {
        db.prepare(
          "UPDATE player_ratings SET ovr=?, pot=?, team_id=?, age=?, source_upload_id=? WHERE id=?"
        ).run(ovr, pot, teamId ?? null, row.age ? parseInt(row.age) : null, ctx.uploadId, existingRating.id);
      } else {
        db.prepare(
          `INSERT INTO player_ratings (id, player_id, season_id, team_id, ovr, pot, age, source_upload_id, created_at)
           VALUES (?,?,?,?,?,?,?,?,?)`
        ).run(generateId(), player.id, ctx.seasonId, teamId ?? null, ovr, pot,
          row.age ? parseInt(row.age) : null, ctx.uploadId, new Date().toISOString());
      }
    }

    // Upsert stats if present
    const pts = row.pts ? parseFloat(row.pts) : null;
    if (pts != null) {
      const db = getDb();
      const existingStat = db
        .prepare("SELECT id FROM player_season_stats WHERE player_id = ? AND season_id = ?")
        .get(player.id, ctx.seasonId) as any;

      const statData = {
        gp: row.gp ? parseInt(row.gp) : null,
        mpg: row.mpg ? parseFloat(row.mpg) : null,
        pts, trb: row.trb ? parseFloat(row.trb) : null,
        ast: row.ast ? parseFloat(row.ast) : null,
        stl: row.stl ? parseFloat(row.stl) : null,
        blk: row.blk ? parseFloat(row.blk) : null,
        tov: row.tov ? parseFloat(row.tov) : null,
        per: row.per ? parseFloat(row.per) : null,
      };

      if (existingStat) {
        db.prepare(
          `UPDATE player_season_stats SET team_id=?, gp=?, mpg=?, pts=?, trb=?, ast=?,
           stl=?, blk=?, tov=?, per=?, source_upload_id=? WHERE id=?`
        ).run(teamId ?? null, statData.gp, statData.mpg, statData.pts, statData.trb,
          statData.ast, statData.stl, statData.blk, statData.tov, statData.per,
          ctx.uploadId, existingStat.id);
      } else {
        db.prepare(
          `INSERT INTO player_season_stats (id, player_id, season_id, team_id, gp, mpg, pts,
           trb, ast, stl, blk, tov, per, source_upload_id, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        ).run(generateId(), player.id, ctx.seasonId, teamId ?? null,
          statData.gp, statData.mpg, statData.pts, statData.trb, statData.ast,
          statData.stl, statData.blk, statData.tov, statData.per,
          ctx.uploadId, new Date().toISOString());
      }
    }

    processed++;
  }

  return { processed, skipped };
}

function ingestStandings(
  rows: Record<string, string>[],
  ctx: IngestContext,
  errors: string[]
): { processed: number; skipped: number } {
  let processed = 0;
  let skipped = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const teamAbbrev = row.teamAbbrev?.trim();
    const wins = row.wins ? parseInt(row.wins) : NaN;
    const losses = row.losses ? parseInt(row.losses) : NaN;

    if (!teamAbbrev || isNaN(wins) || isNaN(losses)) {
      errors.push(`Row ${i + 1}: Missing team abbrev, wins, or losses`);
      skipped++;
      continue;
    }

    const team = getTeamByAbbrev(ctx.leagueId, teamAbbrev);
    if (!team) {
      errors.push(`Row ${i + 1}: Unknown team '${teamAbbrev}'`);
      skipped++;
      continue;
    }

    upsertStanding(ctx.seasonId, team.id, {
      wins, losses,
      seed: row.seed ? parseInt(row.seed) : undefined,
      confRank: row.confRank ? parseInt(row.confRank) : undefined,
      streak: row.streak?.trim(),
      last10: row.last10?.trim(),
      sourceUploadId: ctx.uploadId,
    });
    processed++;
  }

  return { processed, skipped };
}

function ingestContracts(
  rows: Record<string, string>[],
  ctx: IngestContext,
  errors: string[]
): { processed: number; skipped: number } {
  let processed = 0;
  let skipped = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const playerName = row.playerName?.trim();
    const salaryStr = row.salary?.replace(/[$,MKk]/g, "").trim();

    if (!playerName || !salaryStr || isNaN(Number(salaryStr))) {
      errors.push(`Row ${i + 1}: Missing player name or valid salary`);
      skipped++;
      continue;
    }

    let salary = parseFloat(salaryStr);
    if (row.salary && /[Mm]/.test(row.salary) && salary < 1000) salary *= 1_000_000;
    if (row.salary && /[Kk]/.test(row.salary) && salary < 1_000_000) salary *= 1_000;

    const player = findOrCreatePlayer(ctx.leagueId, { name: playerName });

    const teamAbbrev = row.teamAbbrev?.trim();
    let teamId: string | undefined;
    if (teamAbbrev) {
      const team = getTeamByAbbrev(ctx.leagueId, teamAbbrev);
      if (team) teamId = team.id;
    }

    upsertContract(player.id, ctx.seasonId, {
      teamId,
      salary,
      yearsRemaining: row.yearsRemaining ? parseInt(row.yearsRemaining) : undefined,
      sourceUploadId: ctx.uploadId,
    });
    processed++;
  }

  return { processed, skipped };
}
