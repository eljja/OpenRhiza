import { NextResponse } from "next/server";

import { searchRegistry } from "@/app/registry-data";
import { fail, ok } from "@/lib/openrhiza-v1";
import { sanitizeApiError } from "@/lib/request-guard";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim();
    const limitParam = Number(url.searchParams.get("limit") ?? "8");
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 25) : 8;
    return NextResponse.json(ok(searchRegistry(q, limit)));
  } catch (error) {
    return NextResponse.json(fail(sanitizeApiError(error), 500), { status: 500 });
  }
}
