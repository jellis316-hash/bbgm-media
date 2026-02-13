"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import { useLeague } from "../components/league-context";

const CSV_TYPES = [
  "TEAMS", "PLAYERS", "PLAYER_BIOS", "PLAYER_RATINGS", "PLAYER_STATS",
  "GAME_LOGS", "STANDINGS", "POWER_RANKINGS", "CONTRACTS",
  "TRANSACTIONS", "DRAFT_CLASS",
] as const;

interface Upload {
  id: string;
  filename: string;
  kind: string;
  csvType: string | null;
  parsed: number;
  rowCount: number | null;
  parsedSummary: string | null;
  createdAt: string;
}

interface DataHealth {
  teams: number;
  players: number;
  transactions: number;
  hasRatings: boolean;
  hasStats: boolean;
  hasPowerRankings: boolean;
  hasStandings: boolean;
  contractCoverage: number;
  warnings: string[];
}

interface ParseResult {
  status: string;
  summary: { rowsProcessed: number; rowsSkipped: number; errors: string[] };
}

export default function IngestPage() {
  const params = useParams();
  const leagueId = params.leagueId as string;
  const { activeSeason } = useLeague();

  const [uploads, setUploads] = useState<Upload[]>([]);
  const [health, setHealth] = useState<DataHealth | null>(null);
  const [dragging, setDragging] = useState(false);
  const [parseResults, setParseResults] = useState<Record<string, ParseResult>>({});
  const [parsing, setParsing] = useState<Record<string, boolean>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const seasonId = activeSeason?.id;

  const fetchData = useCallback(async () => {
    if (!seasonId) return;
    const [uploadsRes, healthRes] = await Promise.all([
      fetch(`/api/leagues/${leagueId}/uploads?seasonId=${seasonId}`),
      fetch(`/api/leagues/${leagueId}/data-health?seasonId=${seasonId}`),
    ]);
    setUploads((await uploadsRes.json()).uploads);
    setHealth(await healthRes.json());
  }, [leagueId, seasonId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const uploadFile = async (file: File, csvType?: string) => {
    if (!seasonId) return;
    const form = new FormData();
    form.append("file", file);
    form.append("seasonId", seasonId);
    form.append("kind", file.type.startsWith("image/") ? "screenshot" : "csv");
    if (csvType) form.append("csvType", csvType);

    await fetch(`/api/leagues/${leagueId}/uploads`, {
      method: "POST",
      body: form,
    });
    fetchData();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      await uploadFile(file);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      await uploadFile(file);
    }
    e.target.value = "";
  };

  const setCsvType = async (uploadId: string, csvType: string) => {
    // For MVP, re-upload with type set — or we patch. Since we don't have a PATCH,
    // update local state and use it during parse.
    setUploads((prev) =>
      prev.map((u) => (u.id === uploadId ? { ...u, csvType } : u))
    );
  };

  const parseUpload = async (upload: Upload) => {
    const csvType = upload.csvType;
    if (!csvType) return;

    setParsing((p) => ({ ...p, [upload.id]: true }));
    const res = await fetch(
      `/api/leagues/${leagueId}/uploads/${upload.id}/parse`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }
    );
    const result = await res.json();
    setParseResults((p) => ({ ...p, [upload.id]: result }));
    setParsing((p) => ({ ...p, [upload.id]: false }));
    fetchData();
  };

  if (!seasonId) {
    return (
      <div className="max-w-3xl mx-auto p-8">
        <p className="text-neutral-500">
          Set up a season first in{" "}
          <a href={`/league/${leagueId}/season-setup`} className="text-amber-400 underline">
            Season Setup
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      <h2 className="text-xl font-bold mb-1">Data Ingest</h2>
      <p className="text-sm text-neutral-500 mb-6">
        Upload CSV files from Basketball GM, tag their type, and parse them into the database.
      </p>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors mb-6 ${
          dragging
            ? "border-amber-500 bg-amber-500/5"
            : "border-neutral-700 hover:border-neutral-600"
        }`}
      >
        <p className="text-neutral-400 text-sm">
          Drop CSV or screenshot files here, or click to browse
        </p>
        <p className="text-neutral-600 text-xs mt-1">
          Supports .csv, .png, .jpg
        </p>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept=".csv,.png,.jpg,.jpeg"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Upload list */}
      {uploads.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-neutral-300 mb-3">
            Uploaded Files
          </h3>
          <div className="space-y-2">
            {uploads.map((upload) => (
              <div
                key={upload.id}
                className="bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono text-neutral-300 truncate flex-1">
                    {upload.filename}
                  </span>

                  {upload.kind === "csv" && (
                    <select
                      value={upload.csvType || ""}
                      onChange={(e) => setCsvType(upload.id, e.target.value)}
                      className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-xs text-neutral-300"
                    >
                      <option value="">Select type…</option>
                      {CSV_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  )}

                  {upload.kind === "csv" && upload.csvType && (
                    <button
                      onClick={() => parseUpload(upload)}
                      disabled={parsing[upload.id]}
                      className="px-3 py-1 text-xs bg-amber-500/20 text-amber-400 rounded hover:bg-amber-500/30 disabled:opacity-40 transition-colors"
                    >
                      {parsing[upload.id]
                        ? "Parsing…"
                        : upload.parsed
                        ? "Re-parse"
                        : "Parse"}
                    </button>
                  )}

                  {upload.parsed === 1 && (
                    <span className="text-xs text-green-400">
                      ✓ {upload.rowCount} rows
                    </span>
                  )}

                  {upload.kind === "screenshot" && (
                    <span className="text-xs text-neutral-500">Screenshot</span>
                  )}
                </div>

                {/* Parse result */}
                {parseResults[upload.id] && (
                  <div className="mt-2 text-xs">
                    <span
                      className={
                        parseResults[upload.id].status === "success"
                          ? "text-green-400"
                          : parseResults[upload.id].status === "partial"
                          ? "text-amber-400"
                          : "text-red-400"
                      }
                    >
                      {parseResults[upload.id].status.toUpperCase()}
                    </span>
                    <span className="text-neutral-500 ml-2">
                      {parseResults[upload.id].summary.rowsProcessed} processed,{" "}
                      {parseResults[upload.id].summary.rowsSkipped} skipped
                    </span>
                    {parseResults[upload.id].summary.errors.length > 0 && (
                      <div className="mt-1 text-red-400/80 space-y-0.5">
                        {parseResults[upload.id].summary.errors.slice(0, 5).map((err, i) => (
                          <div key={i}>· {err}</div>
                        ))}
                        {parseResults[upload.id].summary.errors.length > 5 && (
                          <div className="text-neutral-600">
                            …and {parseResults[upload.id].summary.errors.length - 5} more
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data Health Panel */}
      {health && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-neutral-300 mb-4">
            Data Health — Season {activeSeason?.year}
          </h3>

          <div className="grid grid-cols-4 gap-4 mb-4">
            <HealthStat label="Teams" value={health.teams} />
            <HealthStat label="Players" value={health.players} />
            <HealthStat label="Transactions" value={health.transactions} />
            <HealthStat
              label="Contract Coverage"
              value={`${health.contractCoverage}%`}
            />
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            <HealthBadge label="Standings" ok={health.hasStandings} />
            <HealthBadge label="Power Rankings" ok={health.hasPowerRankings} />
            <HealthBadge label="Ratings" ok={health.hasRatings} />
            <HealthBadge label="Stats" ok={health.hasStats} />
          </div>

          {health.warnings.length > 0 && (
            <div className="space-y-1">
              {health.warnings.map((w, i) => (
                <div key={i} className="text-xs text-amber-400/80">
                  ⚠ {w}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function HealthStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <div className="text-2xl font-bold text-neutral-100 font-mono">{value}</div>
      <div className="text-xs text-neutral-500">{label}</div>
    </div>
  );
}

function HealthBadge({ label, ok }: { label: string; ok: boolean }) {
  return (
    <span
      className={`text-xs px-2.5 py-1 rounded-full ${
        ok
          ? "bg-green-500/10 text-green-400 border border-green-500/20"
          : "bg-neutral-800 text-neutral-500 border border-neutral-700"
      }`}
    >
      {ok ? "✓" : "✗"} {label}
    </span>
  );
}
