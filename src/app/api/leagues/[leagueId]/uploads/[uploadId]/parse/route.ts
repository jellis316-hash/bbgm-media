import { NextRequest, NextResponse } from "next/server";
import { getUpload } from "@/lib/data/uploads";
import { ingestCsv } from "@/lib/ingest/csv-ingest";
import type { CsvType } from "@/types";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ leagueId: string; uploadId: string }> }
) {
  const { leagueId, uploadId } = await params;
  const body = await req.json().catch(() => ({}));

  const upload = getUpload(uploadId);
  if (!upload) {
    return NextResponse.json(
      { error: "Upload not found", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  if (upload.kind !== "csv") {
    return NextResponse.json(
      { error: "Only CSV uploads can be parsed", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  if (!upload.csvType) {
    return NextResponse.json(
      { error: "CSV type must be set before parsing", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const result = await ingestCsv(
    upload.csvType as CsvType,
    upload.storagePath,
    {
      leagueId,
      seasonId: upload.seasonId,
      uploadId: upload.id,
    },
    body.mapping || undefined
  );

  return NextResponse.json(result);
}
