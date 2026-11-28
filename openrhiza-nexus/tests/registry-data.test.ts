import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { formatByteSize, formatRelativeTime } from "../src/lib/format.ts";
import { computeNodeLiveness } from "../src/lib/node-liveness.ts";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "openrhiza-test-"));
const tmpDb = path.join(tmpDir, "openrhiza.db");
process.env.OPENRHIZA_DB_PATH = tmpDb;

test("computeNodeLiveness derives honest online/idle/offline state from last_seen", () => {
  const now = Date.parse("2026-11-28T12:00:00Z");
  assert.equal(computeNodeLiveness("2026-11-28T11:55:00Z", "online", now), "online");
  assert.equal(computeNodeLiveness("2026-11-28T06:00:00Z", "online", now), "idle");
  assert.equal(computeNodeLiveness("2026-04-18T12:30:00Z", "online", now), "offline");
  assert.equal(computeNodeLiveness("not-a-date", "online", now), "offline");
});

test("formatRelativeTime and formatByteSize produce concise human-readable strings", () => {
  const now = Date.parse("2026-11-28T12:00:00Z");
  assert.equal(formatRelativeTime("2026-11-28T11:59:30Z", now), "just now");
  assert.equal(formatRelativeTime("2026-11-28T11:45:00Z", now), "15m ago");
  assert.equal(formatRelativeTime("2026-11-28T09:00:00Z", now), "3h ago");
  assert.equal(formatRelativeTime("2026-11-20T12:00:00Z", now), "8d ago");
  assert.equal(formatByteSize(512), "512 B");
  assert.equal(formatByteSize(2048), "2.0 KB");
  assert.equal(formatByteSize(1_572_864), "1.50 MB");
});

test("registry-data creates secondary indexes, eliminates N+1, paginates, searches, and builds graph", async () => {
  const registry = await import("../src/app/registry-data.ts");

  // Trigger DB init + seed
  const driversWithStats = registry.listDriversWithStats();
  assert.ok(driversWithStats.length >= 3, "seeded drivers should be returned");
  assert.equal(typeof driversWithStats[0].votes.upvotes, "number");
  assert.equal(typeof driversWithStats[0].artifact_count, "number");
  assert.equal(typeof driversWithStats[0].evaluation_count, "number");

  // Upload a driver artifact and verify artifact metadata (byte_size + sha256)
  const uploaded = registry.uploadGeneratedDriver({
    protocol_version: "v1",
    node_id: "test-node-01",
    match_key: "pci:8086:100e",
    display_name: "Intel e1000 Native Driver",
    hardware: "Intel 82540EM",
    source_type: "seed_local_wasm",
    model: "test-builder",
    prompt_hash: "abc123",
    payload_text: "base64:AGFzbQEAAAA=",
  });
  const artifacts = registry.listDriverArtifactsForDriver(uploaded.driver_id);
  assert.ok(artifacts.length >= 1);
  assert.equal(artifacts[0].sha256.length, 64);
  assert.ok(artifacts[0].byte_size > 0);

  // Add multiple evaluations and test pagination + filtering
  for (let i = 0; i < 6; i++) {
    registry.recordEvaluation({
      protocol_version: "v1",
      node_id: "test-node-01",
      subject_type: i % 2 === 0 ? "driver" : "skill",
      subject_id: uploaded.driver_id,
      subject_label: `Eval Item ${i}`,
      driver_id: uploaded.driver_id,
      hardware_match_key: "pci:8086:100e",
      stability_score: 80 + i,
      performance_score: 75 + i,
      notes: [`Run note ${i}`],
    });
  }

  const page1 = registry.listEvaluationsPaginated({ page: 1, pageSize: 3, subjectType: "driver" });
  assert.equal(page1.items.length, 3);
  assert.ok(page1.total >= 3);
  assert.ok(page1.totalPages >= 1);
  assert.ok(page1.items.every((item: { subject: string }) => item.subject.toLowerCase().startsWith("driver:")));

  // Search across all entity types
  const search = registry.searchRegistry("e1000");
  assert.ok(search.drivers.length >= 1);
  assert.ok(search.total >= 1);

  // Dashboard telemetry KPIs and activity stream
  const telemetry = registry.getDashboardTelemetry();
  assert.ok(telemetry.counts.drivers >= 3);
  assert.ok(telemetry.counts.evaluations >= 6);
  assert.ok(telemetry.recentActivity.length >= 1);
  assert.equal(typeof telemetry.avgStability, "number");

  // Capability graph and hardware compatibility matrix
  const graph = registry.getCapabilityGraph();
  assert.ok(graph.hclRows.length >= 1);
  assert.ok(graph.nodes.length >= 1);
  assert.ok(graph.edges.length >= 1);

  // DB health & indexes check
  const health = registry.checkDatabaseHealth();
  assert.equal(health.ok, true);
  assert.ok(health.indexCount >= 6, `expected >= 6 indexes, got ${health.indexCount}`);
});
