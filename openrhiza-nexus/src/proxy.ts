import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { isDisallowedNextActionRequest } from "@/lib/request-guard";

export function proxy(request: NextRequest) {
  if (isDisallowedNextActionRequest(request)) {
    return NextResponse.json(
      {
        success: false,
        message: "Server Actions are not enabled on this service.",
        status: 404,
      },
      {
        status: 404,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  }

  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
