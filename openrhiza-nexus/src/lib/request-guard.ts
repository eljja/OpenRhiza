import crypto from "node:crypto";

export interface WriteAccessCheckInput {
  request: Request;
  rawBody: string;
  configuredToken?: string;
  lookupNodePublicKey?: (nodeId: string) => string | null;
  maxTimestampSkewSec?: number;
}

export interface WriteAccessResult {
  allowed: boolean;
  status: number;
  authMode?: "open" | "token" | "ed25519";
  message?: string;
}

export function isDisallowedNextActionRequest(request: Request): boolean {
  if (request.method !== "POST") {
    return false;
  }
  return Boolean(request.headers.get("next-action") || request.headers.get("x-action"));
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyEd25519Signature(
  request: Request,
  rawBody: string,
  lookupNodePublicKey: (nodeId: string) => string | null,
  maxSkewSec: number,
): boolean {
  const nodeId = request.headers.get("x-openrhiza-node-id")?.trim();
  const timestampRaw = request.headers.get("x-openrhiza-timestamp")?.trim();
  const signatureB64 = request.headers.get("x-openrhiza-signature")?.trim();

  if (!nodeId || !timestampRaw || !signatureB64) {
    return false;
  }

  const tsSec = Number(timestampRaw);
  if (!Number.isFinite(tsSec)) {
    return false;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsSec) > maxSkewSec) {
    return false;
  }

  const publicKeyPem = lookupNodePublicKey(nodeId);
  if (!publicKeyPem || !publicKeyPem.includes("BEGIN PUBLIC KEY")) {
    return false;
  }

  try {
    const keyObject = crypto.createPublicKey(publicKeyPem);
    const sigBuffer = Buffer.from(signatureB64, "base64");
    const payload = Buffer.from(`${timestampRaw}.${rawBody}`, "utf8");
    return crypto.verify(null, payload, keyObject, sigBuffer);
  } catch {
    return false;
  }
}

export function verifyWriteAccess(input: WriteAccessCheckInput): WriteAccessResult {
  const token = (input.configuredToken ?? process.env.OPENRHIZA_WRITE_TOKEN ?? "").trim();
  if (!token) {
    return { allowed: true, status: 200, authMode: "open" };
  }

  const authHeader = input.request.headers.get("authorization") ?? "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const directToken = (input.request.headers.get("x-openrhiza-token") ?? "").trim();

  if (
    (bearerToken && timingSafeStringEqual(bearerToken, token)) ||
    (directToken && timingSafeStringEqual(directToken, token))
  ) {
    return { allowed: true, status: 200, authMode: "token" };
  }

  if (
    input.lookupNodePublicKey &&
    verifyEd25519Signature(
      input.request,
      input.rawBody,
      input.lookupNodePublicKey,
      input.maxTimestampSkewSec ?? 300,
    )
  ) {
    return { allowed: true, status: 200, authMode: "ed25519" };
  }

  return {
    allowed: false,
    status: 401,
    message: "Unauthorized: valid bearer token or Ed25519 node signature is required.",
  };
}

export interface RateLimiterOptions {
  maxRequests: number;
  windowMs: number;
  now?: () => number;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function createRateLimiter(options: RateLimiterOptions) {
  const hits = new Map<string, number[]>();
  const clock = options.now ?? (() => Date.now());

  return {
    check(key: string): RateLimitDecision {
      const nowMs = clock();
      const cutoff = nowMs - options.windowMs;
      const existing = (hits.get(key) ?? []).filter((ts) => ts > cutoff);

      if (existing.length >= options.maxRequests) {
        const oldest = existing[0] ?? nowMs;
        const retryMs = Math.max(1000, oldest + options.windowMs - nowMs);
        hits.set(key, existing);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: Math.ceil(retryMs / 1000),
        };
      }

      existing.push(nowMs);
      hits.set(key, existing);

      // Keep memory bounded if many distinct IPs hit the server
      if (hits.size > 5000) {
        for (const [k, timestamps] of hits) {
          if (timestamps.every((ts) => ts <= cutoff)) {
            hits.delete(k);
          }
        }
      }

      return {
        allowed: true,
        remaining: Math.max(0, options.maxRequests - existing.length),
        retryAfterSec: 0,
      };
    },
  };
}

export function getClientKey(request: Request, fallbackNodeId?: string): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return forwarded || realIp || fallbackNodeId || "anonymous";
}

export function sanitizeApiError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (/Unexpected token|JSON|Unexpected end of JSON/i.test(raw)) {
    return "Invalid JSON request body.";
  }
  if (/SQLITE|SQL logic error|database is locked|constraint failed/i.test(raw)) {
    return "Database constraint error.";
  }
  if (
    /not found|required|Unsupported protocol|not configured|No downloadable artifact/i.test(raw)
  ) {
    return raw;
  }
  return "Internal server error.";
}

export const defaultWriteRateLimiter = createRateLimiter({
  maxRequests: 60,
  windowMs: 60_000,
});

export const defaultLlmRateLimiter = createRateLimiter({
  maxRequests: 15,
  windowMs: 60_000,
});
