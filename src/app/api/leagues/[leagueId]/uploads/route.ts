import { NextRequest, NextResponse } from "next/server";
import { createUpload, listUploads } from "@/lib/data/uploads";
import path from "path";
import fs from "fs";

const UPLOAD_DIR = process.env.UPLOAD_PATH || "./data/uploads";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ leagueId: string }> }
) {
  const { leagueId } = await params;
  const seasonId = req.nextUrl.searchParams.get("seasonId") || undefined;
  const uploads = listUploads(leagueId, seasonId);
  return NextResponse.json({ uploads });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ leagueId: string }> }
) {
  const { leagueId } = await params;

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const seasonId = formData.get("seasonId") as string | null;
  const kind = (formData.get("kind") as string) || "csv";
  const csvType = formData.get("csvType") as string | null;

  if (!file) {
    return NextResponse.json(
      { error: "No file provided", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }
  if (!seasonId) {
    return NextResponse.json(
      { error: "seasonId is required", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  // Ensure upload directory exists
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }

  // Save file to disk
  const ext = path.extname(file.name) || (kind === "csv" ? ".csv" : ".png");
  const storedName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const storagePath = path.join(UPLOAD_DIR, storedName);

  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(storagePath, buffer);

  const upload = createUpload({
    leagueId,
    seasonId,
    kind: kind as "csv" | "screenshot",
    csvType: csvType as any,
    filename: file.name,
    mimeType: file.type || undefined,
    storagePath,
  });

  return NextResponse.json({ upload }, { status: 201 });
}
