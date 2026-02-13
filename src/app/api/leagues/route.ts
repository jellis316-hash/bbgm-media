import { NextRequest, NextResponse } from "next/server";
import { createLeague, listLeagues } from "@/lib/data/leagues";

export async function GET() {
  const leagues = listLeagues();
  return NextResponse.json({ leagues });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, description } = body;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json(
      { error: "League name is required", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const league = createLeague(name.trim(), description?.trim());
  return NextResponse.json({ league }, { status: 201 });
}
