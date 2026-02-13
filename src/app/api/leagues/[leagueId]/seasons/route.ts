import { NextRequest, NextResponse } from "next/server";
import {
  createSeason,
  listSeasons,
  getSeasonByYear,
} from "@/lib/data/seasons";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ leagueId: string }> }
) {
  const { leagueId } = await params;
  const seasons = listSeasons(leagueId);
  return NextResponse.json({ seasons });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ leagueId: string }> }
) {
  const { leagueId } = await params;
  const body = await req.json();
  const { year } = body;

  if (!year || typeof year !== "number") {
    return NextResponse.json(
      { error: "Season year is required (number)", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const existing = getSeasonByYear(leagueId, year);
  if (existing) {
    return NextResponse.json(
      { error: `Season ${year} already exists`, code: "CONFLICT" },
      { status: 409 }
    );
  }

  const season = createSeason(leagueId, year);
  return NextResponse.json({ season }, { status: 201 });
}
