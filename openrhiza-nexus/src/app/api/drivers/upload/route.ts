import { NextResponse } from "next/server";

import { archiveUploadedDriver } from "@/app/registry-data";
import { parseAndGuardWriteRequest } from "@/lib/api-write-helper";
import { sanitizeApiError } from "@/lib/request-guard";

export async function POST(req: Request) {
  try {
    const guarded = await parseAndGuardWriteRequest<{
      node_id?: string;
      hardware_id?: string;
      hardware_name?: string;
      display_name?: string;
      code_snippet?: string;
      warnings?: string;
    }>(req);
    if (!guarded.ok) return guarded.response;

    const archived = archiveUploadedDriver(guarded.body);

    return NextResponse.json({
      success: true,
      message: archived.message,
      id: archived.id,
    });
  } catch (err) {
    return NextResponse.json({ success: false, error: sanitizeApiError(err) }, { status: 500 });
  }
}
