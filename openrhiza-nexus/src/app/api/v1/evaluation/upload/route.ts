import { NextResponse } from "next/server";

import { recordEvaluation } from "@/app/registry-data";
import { parseAndGuardWriteRequest } from "@/lib/api-write-helper";
import { fail, isV1Protocol, ok, type EvaluationUploadRequest } from "@/lib/openrhiza-v1";
import { sanitizeApiError } from "@/lib/request-guard";

export async function POST(req: Request) {
  try {
    const guarded = await parseAndGuardWriteRequest<EvaluationUploadRequest>(req);
    if (!guarded.ok) return guarded.response;
    const body = guarded.body;

    if (!isV1Protocol(body)) {
      return NextResponse.json(fail("Unsupported protocol version."), { status: 400 });
    }

    const subjectId = body.subject_id ?? body.driver_id;
    if (!body.node_id || !subjectId) {
      return NextResponse.json(fail("node_id and subject_id (or driver_id) are required."), { status: 400 });
    }

    return NextResponse.json(ok(recordEvaluation(body)));
  } catch (error) {
    return NextResponse.json(fail(sanitizeApiError(error), 500), { status: 500 });
  }
}
