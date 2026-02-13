"use client";

import {
  useState,
  useEffect,
  useCallback,
  createContext,
  useContext,
} from "react";
import { useParams } from "next/navigation";

interface League { id: string; name: string }
interface Season { id: string; year: number; currentCheckpointId: string | null }
interface Checkpoint { id: string; phase: string; label: string; gamesPlayed: number | null }
interface FinancialRules { salaryCap: number; luxuryTax: number }

interface LeagueContextType {
  league: League | null;
  seasons: Season[];
  activeSeason: Season | null;
  activeCheckpoint: Checkpoint | null;
  financialRules: FinancialRules | null;
  setActiveSeason: (s: Season | null) => void;
  refresh: () => void;
}

const LeagueContext = createContext<LeagueContextType>({
  league: null, seasons: [], activeSeason: null, activeCheckpoint: null,
  financialRules: null, setActiveSeason: () => {}, refresh: () => {},
});

export function useLeague() {
  return useContext(LeagueContext);
}

export function LeagueProvider({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const leagueId = params.leagueId as string;

  const [league, setLeague] = useState<League | null>(null);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [activeSeason, setActiveSeason] = useState<Season | null>(null);
  const [activeCheckpoint, setActiveCheckpoint] = useState<Checkpoint | null>(null);
  const [financialRules, setFinancialRules] = useState<FinancialRules | null>(null);

  const loadSeasonDetails = useCallback(async (seasonId: string) => {
    const res = await fetch(`/api/leagues/${leagueId}/seasons/${seasonId}`);
    const data = await res.json();
    setActiveCheckpoint(data.currentCheckpoint ?? null);
    setFinancialRules(data.financialRules ?? null);
  }, [leagueId]);

  const refresh = useCallback(async () => {
    const [leagueRes, seasonsRes] = await Promise.all([
      fetch(`/api/leagues/${leagueId}`),
      fetch(`/api/leagues/${leagueId}/seasons`),
    ]);
    const leagueData = await leagueRes.json();
    const seasonsData = await seasonsRes.json();
    setLeague(leagueData.league);
    setSeasons(seasonsData.seasons);
    if (seasonsData.seasons.length > 0) {
      const first = seasonsData.seasons[0];
      setActiveSeason(first);
      loadSeasonDetails(first.id);
    }
  }, [leagueId, loadSeasonDetails]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (activeSeason) loadSeasonDetails(activeSeason.id);
  }, [activeSeason?.id, loadSeasonDetails]);

  return (
    <LeagueContext.Provider
      value={{ league, seasons, activeSeason, activeCheckpoint, financialRules, setActiveSeason, refresh }}
    >
      {children}
    </LeagueContext.Provider>
  );
}
