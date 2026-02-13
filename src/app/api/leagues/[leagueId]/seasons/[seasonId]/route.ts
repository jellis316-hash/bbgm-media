import { NextRequest, NextResponse } from "next/server";
import {
  getSeason,
  getCheckpoint,
  getFinancialRules,
  createCheckpoint,
  upsertFinancialRules,
} from "@/lib/data/seasons";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ leagueId: string; seasonId: string }> }
) {
  const { seasonId } = await params;
  const season = getSeason(seasonId);
  if (!season) {
    return NextResponse.json(
      { error: "Season not found", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  const financialRules = getFinancialRules(seasonId);
  const currentCheckpoint = season.currentCheckpointId
    ? getCheckpoint(season.currentCheckpointId)
    : null;

  return NextResponse.json({ season, financialRules, currentCheckpoint });
}

// POST to this route creates a checkpoint + optionally updates financial rules
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ leagueId: string; seasonId: string }> }
) {
  const { seasonId } = await params;
  const body = await req.json();

  const season = getSeason(seasonId);
  if (!season) {
    return NextResponse.json(
      { error: "Season not found", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  // Create checkpoint
  const { phase, label, gamesPlayed, playoffRound, seriesSummary, dayIndex, customDate } = body;
  if (!phase || !label) {
    return NextResponse.json(
      { error: "phase and label are required", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const checkpoint = createCheckpoint(seasonId, {
    phase,
    label,
    gamesPlayed,
    playoffRound,
    seriesSummary,
    dayIndex,
    customDate,
  });

  // Upsert financial rules if provided
  let financialRules = null;
  if (body.financialRules) {
    const fr = body.financialRules;
    if (!fr.salaryCap || !fr.luxuryTax) {
      return NextResponse.json(
        { error: "salaryCap and luxuryTax are required in financialRules", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }
    financialRules = upsertFinancialRules(seasonId, {
      salaryCap: fr.salaryCap,
      luxuryTax: fr.luxuryTax,
      firstApron: fr.firstApron,
      secondApron: fr.secondApron,
      minTeamSalary: fr.minTeamSalary,
      notes: fr.notes,
    });
  }

  return NextResponse.json({ checkpoint, financialRules }, { status: 201 });
}
