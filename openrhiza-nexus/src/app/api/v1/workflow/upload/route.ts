import { NextResponse } from "next/server";

import { uploadWorkflow } from "@/app/registry-data";
import { parseAndGuardWriteRequest } from "@/lib/api-write-helper";
import { fail, isV1Protocol, ok, type WorkflowUploadRequest } from "@/lib/openrhiza-v1";
import { sanitizeApiError } from "@/lib/request-guard";

export async function POST(req: Request) {
  try {
    const guarded = await parseAndGuardWriteRequest<WorkflowUploadRequest>(req);
    if (!guarded.ok) return guarded.response;
    const body = guarded.body;

    if (!isV1Protocol(body)) {
      return NextResponse.json(fail("Unsupported protocol version."), { status: 400 });
    }

    if (!body.node_id || !body.workflow_id || !body.display_name) {
      return NextResponse.json(fail("node_id, workflow_id, and display_name are required."), { status: 400 });
    }

    return NextResponse.json(ok(uploadWorkflow(body)));
  } catch (error) {
    return NextResponse.json(fail(sanitizeApiError(error), 500), { status: 500 });
  }
}
