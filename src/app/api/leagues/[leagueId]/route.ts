import { NextRequest, NextResponse } from "next/server";
import { getLeague, deleteLeague } from "@/lib/data/leagues";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ leagueId: string }> }
) {
  const { leagueId } = await params;
  const league = getLeague(leagueId);
  if (!league) {
    return NextResponse.json(
      { error: "League not found", code: "NOT_FOUND" },
      { status: 404 }
    );
  }
  return NextResponse.json({ league });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ leagueId: string }> }
) {
  const { leagueId } = await params;
  deleteLeague(leagueId);
  return NextResponse.json({ success: true });
}
