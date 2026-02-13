# Basketball GM Media

Grounded sports journalism for your Basketball GM simulation league. Upload league data, select a journalist persona, and generate realistic NBA-style media coverage.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run database migrations
npm run migrate

# 3. (Optional) Seed sample data
npm run seed

# 4. Copy environment file
cp .env.example .env.local
# Edit .env.local to add your ANTHROPIC_API_KEY (only needed for generation)

# 5. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Current Status (MVP Vertical Slice)

### ✅ Working
- **Leagues**: Create, list, select, delete leagues
- **Season Setup**: Create seasons with year, phase, checkpoint, and financial rules
- **Data Ingest**: Upload CSVs, tag with type (Teams/Players/Standings/Contracts), parse into database
- **CSV Parsing**: Auto-detect column mappings for standard BBGM exports; handles Players CSV with embedded ratings, stats, and contracts
- **Data Health**: Real-time dashboard showing what data is available per season
- **Multi-league support**: Full league isolation with league-scoped data

### 🔲 Stub (Coming Next)
- Events (auto-detection + manual command mode)
- Generate (prompt assembly + Claude API integration)
- League Memory (season summaries + arcs)
- Outputs Library

## Architecture

- **Next.js 15** (App Router) + TypeScript
- **SQLite** via better-sqlite3 (local, no server needed)
- **Tailwind CSS v4** for styling
- **Papa Parse** for CSV processing
- **ULID** for sortable unique IDs

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # REST API routes
│   │   └── leagues/       # League, season, upload, data-health endpoints
│   ├── league/[leagueId]/ # League-scoped pages
│   │   ├── season-setup/  # Point-in-time + financial rules
│   │   ├── ingest/        # CSV upload + parse + data health
│   │   ├── events/        # (stub)
│   │   ├── generate/      # (stub)
│   │   ├── memory/        # (stub)
│   │   └── outputs/       # (stub)
│   └── page.tsx           # Leagues list (home)
├── lib/
│   ├── db/                # Database connection, migrations, seed
│   ├── data/              # Data access layer (leagues, seasons, teams, players, etc.)
│   ├── ingest/            # CSV parsing and ingestion engine
│   ├── beat-writers.ts    # Deterministic beat writer name generator
│   └── id.ts              # ULID generator
└── types/
    └── index.ts           # Shared TypeScript types
```

## CSV Format Support

The app accepts Basketball GM CSV exports. Supported types for the current vertical slice:

| CSV Type | Required Columns | Notes |
|----------|-----------------|-------|
| **Teams** | `Abbrev`, `Team`/`Name` | Also accepts `Region`, `Conference`, `Division` |
| **Players** | `Name` | Also ingests `Pos`, `Team`, `Age`, `Ovr`, `Pot`, `Contract`/`Salary`, stats columns |
| **Standings** | `Team`/`Abbrev`, `W`, `L` | Also accepts `Seed`, `Conf Rank`, `Streak` |
| **Contracts** | `Name`/`Player`, `Salary` | Standalone contract CSV; also extracted from Players CSV |

Column names are auto-matched case-insensitively. Upload Teams first, then Players/Standings.

## Database

SQLite database stored at `./data/bgm.db` (configurable via `DATABASE_PATH` env var).

To reset: delete `./data/bgm.db` and re-run `npm run migrate`.
