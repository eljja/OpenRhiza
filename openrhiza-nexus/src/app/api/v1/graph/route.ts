import { NextResponse } from "next/server";

import { getCapabilityGraph } from "@/app/registry-data";
import { fail, ok } from "@/lib/openrhiza-v1";
import { sanitizeApiError } from "@/lib/request-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(ok(getCapabilityGraph()));
  } catch (error) {
    return NextResponse.json(fail(sanitizeApiError(error), 500), { status: 500 });
  }
}
