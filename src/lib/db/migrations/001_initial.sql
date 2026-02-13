-- Basketball GM Media — Full Schema
-- Migration 001: Initial schema

-- ============================================================
-- LEAGUES
-- ============================================================

CREATE TABLE IF NOT EXISTS leagues (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  description     TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- SEASONS & CONTEXT
-- ============================================================

CREATE TABLE IF NOT EXISTS seasons (
  id                    TEXT PRIMARY KEY,
  league_id             TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  year                  INTEGER NOT NULL,
  current_checkpoint_id TEXT,
  created_at            TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at            TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(league_id, year)
);

CREATE TABLE IF NOT EXISTS season_financial_rules (
  id              TEXT PRIMARY KEY,
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  salary_cap      REAL NOT NULL,
  luxury_tax      REAL NOT NULL,
  first_apron     REAL,
  second_apron    REAL,
  min_team_salary REAL,
  notes           TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(season_id)
);

CREATE TABLE IF NOT EXISTS checkpoints (
  id              TEXT PRIMARY KEY,
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  phase           TEXT NOT NULL,
  label           TEXT NOT NULL,
  games_played    INTEGER,
  playoff_round   INTEGER,
  series_summary  TEXT,
  day_index       INTEGER,
  custom_date     TEXT,
  snapshot_data   TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (phase IN (
    'LOTTERY','DRAFT','FREE_AGENCY','PRESEASON',
    'REGULAR_SEASON','TRADE_DEADLINE','PLAYOFFS',
    'END_OF_SEASON','OFFSEASON'
  ))
);

-- ============================================================
-- TEAMS
-- ============================================================

CREATE TABLE IF NOT EXISTS teams (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  abbrev          TEXT NOT NULL,
  name            TEXT NOT NULL,
  region          TEXT,
  conference      TEXT,
  division        TEXT,
  market_size     TEXT,
  colors          TEXT,
  beat_writer_name TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(league_id, abbrev)
);

-- ============================================================
-- PLAYERS
-- ============================================================

CREATE TABLE IF NOT EXISTS players (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  bbgm_pid        INTEGER,
  name            TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(league_id, bbgm_pid)
);

-- ============================================================
-- PLAYER SEASON DATA
-- ============================================================

CREATE TABLE IF NOT EXISTS player_bios (
  id              TEXT PRIMARY KEY,
  player_id       TEXT NOT NULL REFERENCES players(id),
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  team_id         TEXT REFERENCES teams(id),
  position        TEXT,
  age             INTEGER,
  height          TEXT,
  weight          INTEGER,
  country         TEXT,
  college         TEXT,
  draft_year      INTEGER,
  draft_pick      TEXT,
  experience_years INTEGER,
  mood            REAL,
  bio_notes       TEXT,
  source_upload_id TEXT REFERENCES uploads(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(player_id, season_id)
);

CREATE TABLE IF NOT EXISTS player_ratings (
  id              TEXT PRIMARY KEY,
  player_id       TEXT NOT NULL REFERENCES players(id),
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  team_id         TEXT REFERENCES teams(id),
  ovr             INTEGER,
  pot             INTEGER,
  pos             TEXT,
  age             INTEGER,
  physical        TEXT,
  skills          TEXT,
  source_notes    TEXT,
  source_upload_id TEXT REFERENCES uploads(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(player_id, season_id)
);

CREATE TABLE IF NOT EXISTS player_season_stats (
  id              TEXT PRIMARY KEY,
  player_id       TEXT NOT NULL REFERENCES players(id),
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  team_id         TEXT REFERENCES teams(id),
  gp              INTEGER,
  mpg             REAL,
  pts             REAL,
  trb             REAL,
  ast             REAL,
  stl             REAL,
  blk             REAL,
  tov             REAL,
  ts              REAL,
  per             REAL,
  bpm             REAL,
  source_upload_id TEXT REFERENCES uploads(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(player_id, season_id)
);

CREATE TABLE IF NOT EXISTS player_game_logs (
  id              TEXT PRIMARY KEY,
  player_id       TEXT NOT NULL REFERENCES players(id),
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  team_id         TEXT REFERENCES teams(id),
  game_id         TEXT,
  opponent        TEXT,
  is_playoffs     INTEGER DEFAULT 0,
  minutes         REAL,
  boxscore        TEXT NOT NULL,
  source_upload_id TEXT REFERENCES uploads(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contracts (
  id              TEXT PRIMARY KEY,
  player_id       TEXT NOT NULL REFERENCES players(id),
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  team_id         TEXT REFERENCES teams(id),
  salary          REAL NOT NULL,
  years_remaining INTEGER,
  total_value     REAL,
  contract_text   TEXT,
  is_expiring     INTEGER DEFAULT 0,
  source_upload_id TEXT REFERENCES uploads(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(player_id, season_id)
);

-- ============================================================
-- TEAM SEASON DATA
-- ============================================================

CREATE TABLE IF NOT EXISTS standings (
  id              TEXT PRIMARY KEY,
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  team_id         TEXT NOT NULL REFERENCES teams(id),
  wins            INTEGER NOT NULL,
  losses          INTEGER NOT NULL,
  seed            INTEGER,
  conf_rank       INTEGER,
  streak          TEXT,
  last_10         TEXT,
  source_upload_id TEXT REFERENCES uploads(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(season_id, team_id)
);

CREATE TABLE IF NOT EXISTS power_rankings (
  id              TEXT PRIMARY KEY,
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  team_id         TEXT NOT NULL REFERENCES teams(id),
  rank            INTEGER NOT NULL,
  current_rating  REAL,
  healthy_rating  REAL,
  record_w        INTEGER,
  record_l        INTEGER,
  mov             REAL,
  roster_composite TEXT,
  source_upload_id TEXT REFERENCES uploads(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(season_id, team_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_power_rankings_season_rank
  ON power_rankings(season_id, rank);

-- ============================================================
-- TRANSACTIONS
-- ============================================================

CREATE TABLE IF NOT EXISTS transactions (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  type            TEXT NOT NULL,
  event_date      TEXT,
  teams_involved  TEXT NOT NULL DEFAULT '[]',
  summary         TEXT NOT NULL,
  assets          TEXT,
  source          TEXT NOT NULL DEFAULT 'manual',
  raw_csv_row     TEXT,
  notes           TEXT,
  source_upload_id TEXT REFERENCES uploads(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (type IN ('trade','signing','waiver','extension','draft','coach','other'))
);

-- ============================================================
-- DRAFT
-- ============================================================

CREATE TABLE IF NOT EXISTS draft_picks (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  round           INTEGER NOT NULL,
  pick_number     INTEGER NOT NULL,
  team_id         TEXT REFERENCES teams(id),
  player_id       TEXT REFERENCES players(id),
  prospect_ovr    INTEGER,
  prospect_pot    INTEGER,
  source_upload_id TEXT REFERENCES uploads(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(season_id, round, pick_number)
);

-- ============================================================
-- UPLOADS
-- ============================================================

CREATE TABLE IF NOT EXISTS uploads (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  kind            TEXT NOT NULL,
  csv_type        TEXT,
  filename        TEXT NOT NULL,
  mime_type       TEXT,
  storage_path    TEXT NOT NULL,
  row_count       INTEGER,
  parsed          INTEGER DEFAULT 0,
  parsed_summary  TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (kind IN ('csv','screenshot'))
);

-- ============================================================
-- GENERATED OUTPUTS
-- ============================================================

CREATE TABLE IF NOT EXISTS generated_outputs (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  checkpoint_id   TEXT REFERENCES checkpoints(id),
  checkpoint_snapshot TEXT NOT NULL,
  persona_id      TEXT NOT NULL,
  output_type     TEXT NOT NULL,
  title           TEXT,
  markdown        TEXT NOT NULL,
  prompt_snapshot TEXT,
  related_team_ids TEXT,
  related_player_ids TEXT,
  related_transaction_ids TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- SCREENSHOT ASSOCIATIONS
-- ============================================================

CREATE TABLE IF NOT EXISTS screenshot_associations (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  upload_id       TEXT NOT NULL REFERENCES uploads(id) ON DELETE CASCADE,
  season_id       TEXT NOT NULL REFERENCES seasons(id),
  transaction_id  TEXT REFERENCES transactions(id),
  output_id       TEXT REFERENCES generated_outputs(id),
  caption         TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- NOTES
-- ============================================================

CREATE TABLE IF NOT EXISTS notes (
  id                  TEXT PRIMARY KEY,
  league_id           TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  season_id           TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  checkpoint_id       TEXT REFERENCES checkpoints(id),
  transaction_id      TEXT REFERENCES transactions(id),
  generated_output_id TEXT REFERENCES generated_outputs(id),
  content             TEXT NOT NULL,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- COLUMN MAPPINGS
-- ============================================================

CREATE TABLE IF NOT EXISTS column_mappings (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  csv_type        TEXT NOT NULL,
  profile_name    TEXT NOT NULL,
  mapping         TEXT NOT NULL,
  is_default      INTEGER DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(league_id, csv_type, profile_name)
);

-- ============================================================
-- MEMORY TABLES (stubs for future steps)
-- ============================================================

CREATE TABLE IF NOT EXISTS season_summaries (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  season_id       TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  scope           TEXT NOT NULL,
  team_id         TEXT REFERENCES teams(id),
  player_id       TEXT REFERENCES players(id),
  title           TEXT NOT NULL,
  bullets         TEXT NOT NULL,
  narrative       TEXT NOT NULL,
  stats_highlights TEXT,
  source_data_hash TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (scope IN ('LEAGUE','TEAM','PLAYER'))
);

CREATE TABLE IF NOT EXISTS franchise_arcs (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  team_id         TEXT NOT NULL REFERENCES teams(id),
  start_season_year INTEGER NOT NULL,
  end_season_year INTEGER NOT NULL,
  arc_tags        TEXT NOT NULL,
  key_moments     TEXT NOT NULL,
  recurring_themes TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(league_id, team_id)
);

CREATE TABLE IF NOT EXISTS player_arcs (
  id              TEXT PRIMARY KEY,
  league_id       TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  player_id       TEXT NOT NULL REFERENCES players(id),
  start_season_year INTEGER NOT NULL,
  end_season_year INTEGER NOT NULL,
  arc_tags        TEXT NOT NULL,
  key_moments     TEXT NOT NULL,
  recurring_themes TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(league_id, player_id)
);

-- ============================================================
-- EVENTS (stubs for future steps)
-- ============================================================

CREATE TABLE IF NOT EXISTS events (
  id                    TEXT PRIMARY KEY,
  league_id             TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  season_id             TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  checkpoint_snapshot   TEXT NOT NULL,
  detected              INTEGER NOT NULL DEFAULT 1,
  event_type            TEXT NOT NULL,
  title                 TEXT NOT NULL,
  summary               TEXT NOT NULL,
  related_team_ids      TEXT NOT NULL DEFAULT '[]',
  related_player_ids    TEXT NOT NULL DEFAULT '[]',
  related_transaction_ids TEXT DEFAULT '[]',
  inputs                TEXT NOT NULL DEFAULT '{}',
  evidence              TEXT NOT NULL DEFAULT '[]',
  confidence            INTEGER NOT NULL DEFAULT 50,
  tags                  TEXT NOT NULL DEFAULT '[]',
  status                TEXT NOT NULL DEFAULT 'suggested',
  created_at            TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS event_angles (
  id                    TEXT PRIMARY KEY,
  event_id              TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  title                 TEXT NOT NULL,
  description           TEXT NOT NULL,
  recommended_output_type TEXT NOT NULL,
  recommended_persona_ids TEXT NOT NULL DEFAULT '[]',
  created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_seasons_league ON seasons(league_id);
CREATE INDEX IF NOT EXISTS idx_checkpoints_season ON checkpoints(season_id);
CREATE INDEX IF NOT EXISTS idx_teams_league ON teams(league_id);
CREATE INDEX IF NOT EXISTS idx_players_league ON players(league_id);
CREATE INDEX IF NOT EXISTS idx_player_bios_season ON player_bios(season_id);
CREATE INDEX IF NOT EXISTS idx_player_bios_team ON player_bios(team_id);
CREATE INDEX IF NOT EXISTS idx_player_ratings_season ON player_ratings(season_id);
CREATE INDEX IF NOT EXISTS idx_player_stats_season ON player_season_stats(season_id);
CREATE INDEX IF NOT EXISTS idx_contracts_season ON contracts(season_id);
CREATE INDEX IF NOT EXISTS idx_contracts_team ON contracts(team_id);
CREATE INDEX IF NOT EXISTS idx_game_logs_season ON player_game_logs(season_id);
CREATE INDEX IF NOT EXISTS idx_game_logs_player ON player_game_logs(player_id);
CREATE INDEX IF NOT EXISTS idx_standings_season ON standings(season_id);
CREATE INDEX IF NOT EXISTS idx_power_rankings_season ON power_rankings(season_id);
CREATE INDEX IF NOT EXISTS idx_transactions_league ON transactions(league_id);
CREATE INDEX IF NOT EXISTS idx_transactions_season ON transactions(season_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_draft_picks_season ON draft_picks(season_id);
CREATE INDEX IF NOT EXISTS idx_uploads_league ON uploads(league_id);
CREATE INDEX IF NOT EXISTS idx_uploads_season ON uploads(season_id);
CREATE INDEX IF NOT EXISTS idx_notes_league ON notes(league_id);
CREATE INDEX IF NOT EXISTS idx_notes_season ON notes(season_id);
CREATE INDEX IF NOT EXISTS idx_outputs_league ON generated_outputs(league_id);
CREATE INDEX IF NOT EXISTS idx_outputs_season ON generated_outputs(season_id);
CREATE INDEX IF NOT EXISTS idx_outputs_type ON generated_outputs(output_type);
CREATE INDEX IF NOT EXISTS idx_events_league ON events(league_id);
CREATE INDEX IF NOT EXISTS idx_events_season ON events(season_id);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_event_angles_event ON event_angles(event_id);
CREATE INDEX IF NOT EXISTS idx_season_summaries_season ON season_summaries(season_id);
CREATE INDEX IF NOT EXISTS idx_season_summaries_scope ON season_summaries(season_id, scope);
CREATE INDEX IF NOT EXISTS idx_franchise_arcs_team ON franchise_arcs(team_id);
CREATE INDEX IF NOT EXISTS idx_player_arcs_player ON player_arcs(player_id);
CREATE INDEX IF NOT EXISTS idx_column_mappings_league ON column_mappings(league_id);
