import { NextResponse } from "next/server";

import { getNode } from "@/app/registry-data";
import { fail } from "@/lib/openrhiza-v1";
import {
  defaultLlmRateLimiter,
  defaultWriteRateLimiter,
  getClientKey,
  sanitizeApiError,
  verifyWriteAccess,
} from "@/lib/request-guard";

export interface GuardedJsonResult<T> {
  ok: true;
  body: T;
  authMode: "open" | "token" | "ed25519";
}

export interface GuardedJsonError {
  ok: false;
  response: NextResponse;
}

export async function parseAndGuardWriteRequest<T>(
  req: Request,
  options?: { isLlm?: boolean },
): Promise<GuardedJsonResult<T> | GuardedJsonError> {
  const limiter = options?.isLlm ? defaultLlmRateLimiter : defaultWriteRateLimiter;
  const clientKey = getClientKey(req);
  const limit = limiter.check(clientKey);
  if (!limit.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        fail("Rate limit exceeded. Please retry later.", 429),
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        },
      ),
    };
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch (error) {
    return {
      ok: false,
      response: NextResponse.json(fail(sanitizeApiError(error), 400), { status: 400 }),
    };
  }

  const access = verifyWriteAccess({
    request: req,
    rawBody,
    lookupNodePublicKey: (nodeId) => getNode(nodeId)?.public_key ?? null,
  });

  if (!access.allowed) {
    return {
      ok: false,
      response: NextResponse.json(fail(access.message ?? "Unauthorized.", access.status), {
        status: access.status,
      }),
    };
  }

  try {
    const body = JSON.parse(rawBody) as T;
    return {
      ok: true,
      body,
      authMode: access.authMode ?? "open",
    };
  } catch (error) {
    return {
      ok: false,
      response: NextResponse.json(fail(sanitizeApiError(error), 400), { status: 400 }),
    };
  }
}
