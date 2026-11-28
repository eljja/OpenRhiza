import { NextResponse } from "next/server";

import { checkDatabaseHealth } from "@/app/registry-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = checkDatabaseHealth();
  return NextResponse.json(
    {
      ok: db.ok,
      service: "openrhiza-nexus",
      runtime: "nextjs",
      uptime_sec: Math.floor(process.uptime()),
      database: db,
      timestamp: new Date().toISOString(),
    },
    { status: db.ok ? 200 : 503 },
  );
}
