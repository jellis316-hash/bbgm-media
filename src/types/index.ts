// ============================================================
// ENUMS & CONSTANTS
// ============================================================

export const SEASON_PHASES = [
  "LOTTERY",
  "DRAFT",
  "FREE_AGENCY",
  "PRESEASON",
  "REGULAR_SEASON",
  "TRADE_DEADLINE",
  "PLAYOFFS",
  "END_OF_SEASON",
  "OFFSEASON",
] as const;

export type SeasonPhase = (typeof SEASON_PHASES)[number];

export const CSV_TYPES = [
  "TEAMS",
  "PLAYERS",
  "PLAYER_BIOS",
  "PLAYER_RATINGS",
  "PLAYER_STATS",
  "GAME_LOGS",
  "STANDINGS",
  "POWER_RANKINGS",
  "CONTRACTS",
  "TRANSACTIONS",
  "DRAFT_CLASS",
] as const;

export type CsvType = (typeof CSV_TYPES)[number];

export const OUTPUT_TYPES = [
  "SEASON_PREVIEW",
  "SEASON_REVIEW",
  "TRADE_BREAKDOWN",
  "FREE_AGENCY_REACTION",
  "SALARY_CAP_ANALYSIS",
  "POWER_RANKINGS_COLUMN",
  "AWARD_RACE_COLUMN",
  "DRAFT_SCOUTING_REPORT",
  "MOCK_TWEET_THREAD",
  "SI_COVER",
] as const;

export type OutputType = (typeof OUTPUT_TYPES)[number];

// ============================================================
// CORE ENTITIES
// ============================================================

export interface League {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Season {
  id: string;
  leagueId: string;
  year: number;
  currentCheckpointId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Checkpoint {
  id: string;
  seasonId: string;
  phase: SeasonPhase;
  label: string;
  gamesPlayed: number | null;
  playoffRound: number | null;
  seriesSummary: string | null;
  dayIndex: number | null;
  customDate: string | null;
  snapshotData: string | null; // JSON
  createdAt: string;
}

export interface SeasonFinancialRules {
  id: string;
  seasonId: string;
  salaryCap: number;
  luxuryTax: number;
  firstApron: number | null;
  secondApron: number | null;
  minTeamSalary: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Team {
  id: string;
  leagueId: string;
  abbrev: string;
  name: string;
  region: string | null;
  conference: string | null;
  division: string | null;
  marketSize: "small" | "mid" | "big" | null;
  colors: string | null; // JSON array
  beatWriterName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Player {
  id: string;
  leagueId: string;
  bbgmPid: number | null;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlayerBio {
  id: string;
  playerId: string;
  seasonId: string;
  teamId: string | null;
  position: string | null;
  age: number | null;
  height: string | null;
  weight: number | null;
  country: string | null;
  college: string | null;
  draftYear: number | null;
  draftPick: string | null;
  experienceYears: number | null;
  mood: number | null;
  bioNotes: string | null;
  sourceUploadId: string | null;
  createdAt: string;
}

export interface PlayerRating {
  id: string;
  playerId: string;
  seasonId: string;
  teamId: string | null;
  ovr: number | null;
  pot: number | null;
  pos: string | null;
  age: number | null;
  physical: string | null; // JSON
  skills: string | null; // JSON
  sourceNotes: string | null;
  sourceUploadId: string | null;
  createdAt: string;
}

export interface PlayerSeasonStats {
  id: string;
  playerId: string;
  seasonId: string;
  teamId: string | null;
  gp: number | null;
  mpg: number | null;
  pts: number | null;
  trb: number | null;
  ast: number | null;
  stl: number | null;
  blk: number | null;
  tov: number | null;
  ts: number | null;
  per: number | null;
  bpm: number | null;
  sourceUploadId: string | null;
  createdAt: string;
}

export interface Contract {
  id: string;
  playerId: string;
  seasonId: string;
  teamId: string | null;
  salary: number;
  yearsRemaining: number | null;
  totalValue: number | null;
  contractText: string | null;
  isExpiring: number;
  sourceUploadId: string | null;
  createdAt: string;
}

export interface StandingsRow {
  id: string;
  seasonId: string;
  teamId: string;
  wins: number;
  losses: number;
  seed: number | null;
  confRank: number | null;
  streak: string | null;
  last10: string | null;
  sourceUploadId: string | null;
  createdAt: string;
}

export interface PowerRankingRow {
  id: string;
  seasonId: string;
  teamId: string;
  rank: number;
  currentRating: number | null;
  healthyRating: number | null;
  recordW: number | null;
  recordL: number | null;
  mov: number | null;
  rosterComposite: string | null; // JSON
  sourceUploadId: string | null;
  createdAt: string;
}

export interface Transaction {
  id: string;
  leagueId: string;
  seasonId: string;
  type: string;
  eventDate: string | null;
  teamsInvolved: string; // JSON array
  summary: string;
  assets: string | null; // JSON array
  source: string;
  rawCsvRow: string | null;
  notes: string | null;
  sourceUploadId: string | null;
  createdAt: string;
}

export interface UserUpload {
  id: string;
  leagueId: string;
  seasonId: string;
  kind: "csv" | "screenshot";
  csvType: CsvType | null;
  filename: string;
  mimeType: string | null;
  storagePath: string;
  rowCount: number | null;
  parsed: number;
  parsedSummary: string | null;
  createdAt: string;
}

export interface ColumnMapping {
  id: string;
  leagueId: string;
  csvType: string;
  profileName: string;
  mapping: string; // JSON
  isDefault: number;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  leagueId: string;
  seasonId: string;
  checkpointId: string | null;
  transactionId: string | null;
  generatedOutputId: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// API TYPES
// ============================================================

export interface DataHealthSummary {
  teams: number;
  players: number;
  transactions: number;
  hasRatings: boolean;
  hasStats: boolean;
  hasPowerRankings: boolean;
  hasStandings: boolean;
  contractCoverage: number; // 0-100
  warnings: string[];
}

export interface ParseResult {
  status: "success" | "partial" | "failed";
  summary: {
    rowsProcessed: number;
    rowsSkipped: number;
    errors: string[];
  };
}

export interface ApiError {
  error: string;
  code: string;
}
