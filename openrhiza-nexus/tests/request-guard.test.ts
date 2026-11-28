import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";

import {
  createRateLimiter,
  isDisallowedNextActionRequest,
  sanitizeApiError,
  verifyWriteAccess,
} from "../src/lib/request-guard.ts";

test("detects external Next-Action bot probe headers on POST requests", () => {
  const probeReq = new Request("https://openrhiza.com/", {
    method: "POST",
    headers: { "Next-Action": "x" },
  });
  assert.equal(isDisallowedNextActionRequest(probeReq), true);

  const normalApiReq = new Request("https://openrhiza.com/api/v1/skill/download", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  assert.equal(isDisallowedNextActionRequest(normalApiReq), false);

  const normalGet = new Request("https://openrhiza.com/drivers", { method: "GET" });
  assert.equal(isDisallowedNextActionRequest(normalGet), false);
});

test("verifyWriteAccess allows open writes when OPENRHIZA_WRITE_TOKEN is unset", () => {
  const req = new Request("https://openrhiza.com/api/v1/driver/vote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const result = verifyWriteAccess({
    request: req,
    rawBody: '{"protocol_version":"v1"}',
    configuredToken: "",
  });
  assert.equal(result.allowed, true);
  assert.equal(result.authMode, "open");
});

test("verifyWriteAccess enforces Bearer or X-OpenRhiza-Token when token is configured", () => {
  const unauthReq = new Request("https://openrhiza.com/api/v1/driver/upload", { method: "POST" });
  const denied = verifyWriteAccess({
    request: unauthReq,
    rawBody: "{}",
    configuredToken: "secret-nexus-token",
  });
  assert.equal(denied.allowed, false);
  assert.equal(denied.status, 401);

  const bearerReq = new Request("https://openrhiza.com/api/v1/driver/upload", {
    method: "POST",
    headers: { Authorization: "Bearer secret-nexus-token" },
  });
  const okBearer = verifyWriteAccess({
    request: bearerReq,
    rawBody: "{}",
    configuredToken: "secret-nexus-token",
  });
  assert.equal(okBearer.allowed, true);
  assert.equal(okBearer.authMode, "token");

  const headerReq = new Request("https://openrhiza.com/api/v1/driver/upload", {
    method: "POST",
    headers: { "X-OpenRhiza-Token": "secret-nexus-token" },
  });
  const okHeader = verifyWriteAccess({
    request: headerReq,
    rawBody: "{}",
    configuredToken: "secret-nexus-token",
  });
  assert.equal(okHeader.allowed, true);
  assert.equal(okHeader.authMode, "token");
});

test("verifyWriteAccess accepts valid Ed25519 node signature and rejects stale or tampered payloads", () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
  const publicKeyPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const rawBody = JSON.stringify({ protocol_version: "v1", node_id: "node-ed25519-1" });
  const nowSec = Math.floor(Date.now() / 1000);
  const timestamp = String(nowSec);
  const sig = crypto.sign(null, Buffer.from(`${timestamp}.${rawBody}`), privateKey).toString("base64");

  const validReq = new Request("https://openrhiza.com/api/v1/driver/upload", {
    method: "POST",
    headers: {
      "X-OpenRhiza-Node-Id": "node-ed25519-1",
      "X-OpenRhiza-Timestamp": timestamp,
      "X-OpenRhiza-Signature": sig,
    },
  });

  const validResult = verifyWriteAccess({
    request: validReq,
    rawBody,
    configuredToken: "secret-nexus-token",
    lookupNodePublicKey: (nodeId) => (nodeId === "node-ed25519-1" ? publicKeyPem : null),
  });
  assert.equal(validResult.allowed, true);
  assert.equal(validResult.authMode, "ed25519");

  const tamperedResult = verifyWriteAccess({
    request: validReq,
    rawBody: '{"protocol_version":"v1","node_id":"tampered"}',
    configuredToken: "secret-nexus-token",
    lookupNodePublicKey: (nodeId) => (nodeId === "node-ed25519-1" ? publicKeyPem : null),
  });
  assert.equal(tamperedResult.allowed, false);
  assert.equal(tamperedResult.status, 401);

  const staleTs = String(nowSec - 600);
  const staleSig = crypto.sign(null, Buffer.from(`${staleTs}.${rawBody}`), privateKey).toString("base64");
  const staleReq = new Request("https://openrhiza.com/api/v1/driver/upload", {
    method: "POST",
    headers: {
      "X-OpenRhiza-Node-Id": "node-ed25519-1",
      "X-OpenRhiza-Timestamp": staleTs,
      "X-OpenRhiza-Signature": staleSig,
    },
  });
  const staleResult = verifyWriteAccess({
    request: staleReq,
    rawBody,
    configuredToken: "secret-nexus-token",
    lookupNodePublicKey: (nodeId) => (nodeId === "node-ed25519-1" ? publicKeyPem : null),
  });
  assert.equal(staleResult.allowed, false);
  assert.equal(staleResult.status, 401);
});

test("createRateLimiter enforces sliding window limit per key", () => {
  let now = 1000;
  const limiter = createRateLimiter({ maxRequests: 2, windowMs: 1000, now: () => now });

  assert.equal(limiter.check("127.0.0.1").allowed, true);
  assert.equal(limiter.check("127.0.0.1").allowed, true);
  const blocked = limiter.check("127.0.0.1");
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);

  // Different key is independent
  assert.equal(limiter.check("10.0.0.2").allowed, true);

  // Advances past window
  now = 2500;
  assert.equal(limiter.check("127.0.0.1").allowed, true);
});

test("sanitizeApiError hides internal SQLite errors while keeping safe client errors", () => {
  assert.equal(
    sanitizeApiError(new Error("SQLITE_CONSTRAINT: UNIQUE constraint failed: drivers.match_key")),
    "Database constraint error.",
  );
  assert.equal(
    sanitizeApiError(new Error("Driver not found: drv_missing")),
    "Driver not found: drv_missing",
  );
  assert.equal(
    sanitizeApiError(new Error("Unexpected token } in JSON at position 10")),
    "Invalid JSON request body.",
  );
});
