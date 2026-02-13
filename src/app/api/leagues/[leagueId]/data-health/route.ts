import { NextRequest, NextResponse } from "next/server";
import { getDataHealth } from "@/lib/data/data-health";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ leagueId: string }> }
) {
  const { leagueId } = await params;
  const seasonId = req.nextUrl.searchParams.get("seasonId");

  if (!seasonId) {
    return NextResponse.json(
      { error: "seasonId query parameter is required", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const health = getDataHealth(leagueId, seasonId);
  return NextResponse.json(health);
}
