"use client";

import { useLeague } from "./league-context";
import { useParams } from "next/navigation";

export function LeagueHeader() {
  const params = useParams();
  const leagueId = params.leagueId as string;
  const { league, activeSeason, activeCheckpoint, financialRules } = useLeague();

  const fmtM = (n: number) => `$${(n / 1_000_000).toFixed(1)}M`;

  const navItems = [
    { href: `/league/${leagueId}/season-setup`, label: "Season Setup", icon: "📅" },
    { href: `/league/${leagueId}/ingest`, label: "Data Ingest", icon: "📊" },
    { href: `/league/${leagueId}/events`, label: "Events", icon: "⚡" },
    { href: `/league/${leagueId}/generate`, label: "Generate", icon: "✍️" },
    { href: `/league/${leagueId}/memory`, label: "Memory", icon: "🧠" },
    { href: `/league/${leagueId}/outputs`, label: "Outputs", icon: "📁" },
  ];

  return (
    <>
      <header className="bg-neutral-900 border-b border-neutral-800 px-5 py-3 flex items-center gap-4 text-sm shrink-0">
        <a href="/" className="text-neutral-500 hover:text-neutral-300 transition-colors">← Leagues</a>
        <div className="h-4 w-px bg-neutral-700" />
        <span className="font-medium text-amber-400">{league?.name || "Loading…"}</span>
        {activeSeason && (
          <>
            <div className="h-4 w-px bg-neutral-700" />
            <span className="text-neutral-300">Season {activeSeason.year}</span>
          </>
        )}
        {activeCheckpoint && (
          <>
            <span className="text-neutral-600">·</span>
            <span className="text-neutral-400">{activeCheckpoint.label}</span>
          </>
        )}
        {financialRules && (
          <>
            <div className="h-4 w-px bg-neutral-700 ml-auto" />
            <span className="text-neutral-500 text-xs">
              Cap {fmtM(financialRules.salaryCap)} · Tax {fmtM(financialRules.luxuryTax)}
            </span>
          </>
        )}
      </header>
      <div className="bg-neutral-900/50 border-b border-neutral-800 px-5 flex gap-1 shrink-0">
        {navItems.map((item) => (
          <a key={item.href} href={item.href}
            className="px-3 py-2 text-xs text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 rounded-t transition-colors">
            {item.icon} {item.label}
          </a>
        ))}
      </div>
    </>
  );
}
