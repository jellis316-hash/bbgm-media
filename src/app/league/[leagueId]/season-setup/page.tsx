"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useLeague } from "../components/league-context";

const PHASES = [
  "LOTTERY", "DRAFT", "FREE_AGENCY", "PRESEASON",
  "REGULAR_SEASON", "TRADE_DEADLINE", "PLAYOFFS",
  "END_OF_SEASON", "OFFSEASON",
] as const;

export default function SeasonSetupPage() {
  const params = useParams();
  const leagueId = params.leagueId as string;
  const router = useRouter();
  const { seasons, activeSeason, refresh } = useLeague();

  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [phase, setPhase] = useState<string>("PRESEASON");
  const [label, setLabel] = useState("");
  const [gamesPlayed, setGamesPlayed] = useState<number>(0);
  const [playoffRound, setPlayoffRound] = useState<number>(1);
  const [salaryCap, setSalaryCap] = useState<number>(136000000);
  const [luxuryTax, setLuxuryTax] = useState<number>(165000000);
  const [firstApron, setFirstApron] = useState<number>(0);
  const [secondApron, setSecondApron] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const autoLabel = () => {
    switch (phase) {
      case "REGULAR_SEASON": return `${gamesPlayed} games played`;
      case "PLAYOFFS": return `Playoffs Round ${playoffRound}`;
      case "TRADE_DEADLINE": return "Trade Deadline";
      case "END_OF_SEASON": return "End of Season";
      default: return phase.replace(/_/g, " ").toLowerCase().replace(/^\w/, c => c.toUpperCase());
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage("");

    // Create season if it doesn't exist for this year
    let seasonId = seasons.find((s) => s.year === year)?.id;
    if (!seasonId) {
      const res = await fetch(`/api/leagues/${leagueId}/seasons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year }),
      });
      if (!res.ok) {
        const err = await res.json();
        setMessage(`Error: ${err.error}`);
        setSaving(false);
        return;
      }
      const data = await res.json();
      seasonId = data.season.id;
    }

    // Create checkpoint + financial rules
    const res = await fetch(
      `/api/leagues/${leagueId}/seasons/${seasonId}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase,
          label: label.trim() || autoLabel(),
          gamesPlayed: phase === "REGULAR_SEASON" ? gamesPlayed : undefined,
          playoffRound: phase === "PLAYOFFS" ? playoffRound : undefined,
          financialRules: {
            salaryCap,
            luxuryTax,
            firstApron: firstApron || undefined,
            secondApron: secondApron || undefined,
          },
        }),
      }
    );

    if (res.ok) {
      setMessage("Season context saved!");
      await refresh();
      setTimeout(() => {
        router.push(`/league/${leagueId}/ingest`);
      }, 500);
    } else {
      const err = await res.json();
      setMessage(`Error: ${err.error}`);
    }
    setSaving(false);
  };

  const fmtM = (n: number) => `$${(n / 1_000_000).toFixed(1)}M`;

  return (
    <div className="max-w-xl mx-auto p-8">
      <h2 className="text-xl font-bold mb-1">Season Setup</h2>
      <p className="text-sm text-neutral-500 mb-6">
        Define the point-in-time and financial rules for your current season.
      </p>

      <div className="space-y-5">
        {/* Year */}
        <Field label="Season Year">
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value) || 0)}
            className="input-field w-32"
          />
        </Field>

        {/* Phase */}
        <Field label="Phase">
          <select
            value={phase}
            onChange={(e) => setPhase(e.target.value)}
            className="input-field"
          >
            {PHASES.map((p) => (
              <option key={p} value={p}>
                {p.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </Field>

        {/* Conditional fields */}
        {phase === "REGULAR_SEASON" && (
          <Field label="Games Played">
            <input
              type="number"
              min={0}
              max={82}
              value={gamesPlayed}
              onChange={(e) => setGamesPlayed(parseInt(e.target.value) || 0)}
              className="input-field w-24"
            />
            <span className="text-xs text-neutral-500 ml-2">of ~82</span>
          </Field>
        )}

        {phase === "PLAYOFFS" && (
          <Field label="Playoff Round">
            <select
              value={playoffRound}
              onChange={(e) => setPlayoffRound(parseInt(e.target.value))}
              className="input-field w-40"
            >
              <option value={1}>Round 1</option>
              <option value={2}>Round 2</option>
              <option value={3}>Conference Finals</option>
              <option value={4}>Finals</option>
            </select>
          </Field>
        )}

        {/* Custom label */}
        <Field label="Checkpoint Label (optional)">
          <input
            type="text"
            placeholder={autoLabel()}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="input-field"
          />
        </Field>

        {/* Financial rules */}
        <div className="border-t border-neutral-800 pt-5 mt-5">
          <h3 className="text-sm font-semibold text-neutral-300 mb-4">
            Financial Rules
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label={`Salary Cap (${fmtM(salaryCap)})`}>
              <input
                type="number"
                value={salaryCap}
                onChange={(e) => setSalaryCap(parseInt(e.target.value) || 0)}
                className="input-field"
              />
            </Field>
            <Field label={`Luxury Tax (${fmtM(luxuryTax)})`}>
              <input
                type="number"
                value={luxuryTax}
                onChange={(e) => setLuxuryTax(parseInt(e.target.value) || 0)}
                className="input-field"
              />
            </Field>
            <Field label="First Apron (optional)">
              <input
                type="number"
                value={firstApron}
                onChange={(e) => setFirstApron(parseInt(e.target.value) || 0)}
                className="input-field"
                placeholder="0"
              />
            </Field>
            <Field label="Second Apron (optional)">
              <input
                type="number"
                value={secondApron}
                onChange={(e) => setSecondApron(parseInt(e.target.value) || 0)}
                className="input-field"
                placeholder="0"
              />
            </Field>
          </div>
        </div>

        {/* Save */}
        <div className="flex items-center gap-3 pt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 bg-amber-500 text-neutral-950 text-sm font-medium rounded hover:bg-amber-400 disabled:opacity-40 transition-colors"
          >
            {saving ? "Saving…" : "Save & Continue to Ingest"}
          </button>
          {message && (
            <span
              className={`text-sm ${
                message.startsWith("Error") ? "text-red-400" : "text-green-400"
              }`}
            >
              {message}
            </span>
          )}
        </div>
      </div>

      {/* Existing seasons */}
      {seasons.length > 0 && (
        <div className="mt-10 border-t border-neutral-800 pt-6">
          <h3 className="text-sm font-semibold text-neutral-400 mb-3">
            Existing Seasons
          </h3>
          <div className="space-y-1">
            {seasons.map((s) => (
              <div
                key={s.id}
                className={`text-sm px-3 py-2 rounded ${
                  activeSeason?.id === s.id
                    ? "bg-neutral-800 text-amber-400"
                    : "text-neutral-500"
                }`}
              >
                Season {s.year}
                {activeSeason?.id === s.id && (
                  <span className="ml-2 text-xs text-neutral-600">(active)</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <style jsx>{`
        :global(.input-field) {
          background: rgb(23 23 23);
          border: 1px solid rgb(64 64 64);
          border-radius: 0.375rem;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          color: rgb(229 229 229);
          width: 100%;
          outline: none;
          transition: border-color 0.15s;
        }
        :global(.input-field:focus) {
          border-color: rgb(245 158 11);
        }
        :global(.input-field::placeholder) {
          color: rgb(115 115 115);
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-400 mb-1.5">
        {label}
      </label>
      <div className="flex items-center">{children}</div>
    </div>
  );
}
