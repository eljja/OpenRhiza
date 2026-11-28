import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import type {
  DriverCommentRequest,
  DriverDownloadRequest,
  DriverQueryRequest,
  DriverUploadRequest,
  DriverVoteRequest,
  EvaluationQueryRequest,
  EvaluationUploadRequest,
  HardwareDevice,
  HardwareReportRequest,
  LlmQueryRequest,
  NodeHeartbeatRequest,
  NodeRegisterRequest,
  PolicyQueryRequest,
  PolicyUploadRequest,
  SkillDownloadRequest,
  SkillQueryRequest,
  SkillUploadRequest,
  SoftwareQueryRequest,
  SoftwareUploadRequest,
  WorkflowUploadRequest,
  WorkflowQueryRequest,
} from "@/lib/openrhiza-v1";

export const registryVersion = "v1";

export interface DriverRecord {
  driver_id: string;
  display_name: string;
  match_key: string;
  hardware: string;
  delivery_type: string;
  stability_score: number;
  performance_score: number;
  summary: string;
  status: "verified" | "testing" | "proposed";
  improvements: string[];
  updated_at: string;
}

export interface DriverCommentRecord {
  comment_id: string;
  driver_id: string;
  node_id: string;
  comment: string;
  created_at: string;
}

export interface DriverVoteSummary {
  upvotes: number;
  downvotes: number;
  score: number;
}

export interface DriverArtifactRecord {
  artifact_id: string;
  driver_id: string;
  node_id: string;
  source_type: string;
  model: string;
  prompt_hash: string;
  payload_text: string;
  created_at: string;
}

export interface SoftwareRecord {
  package_id: string;
  display_name: string;
  category: string;
  delivery: string;
  summary: string;
  status: "available" | "testing" | "planned";
  updated_at: string;
}

export interface LlmRecord {
  model_id: string;
  display_name: string;
  provider: string;
  mode: string;
  summary: string;
  recommended_for: string[];
  status: "online" | "limited" | "planned";
}

export interface SkillRecord {
  skill_id: string;
  display_name: string;
  category: string;
  delivery: string;
  summary: string;
  recommended_for: string[];
  status: "available" | "testing" | "planned";
  updated_at: string;
}

export interface SkillArtifactRecord {
  artifact_id: string;
  skill_id: string;
  source_type: string;
  payload_hex: string;
  created_at: string;
}

export interface WorkflowRecord {
  workflow_id: string;
  display_name: string;
  summary: string;
  status: "available" | "testing" | "planned";
  steps: string[];
  updated_at: string;
}

export interface PolicyRecord {
  policy_id: string;
  scope: "runtime" | "driver" | "storage" | "workflow";
  summary: string;
  status: "active" | "draft";
  rules: string[];
  updated_at: string;
}

export interface NodeRecord {
  node_id: string;
  trust_tier: "software" | "tpm";
  public_key: string;
  hardware_fingerprint: string;
  status: "online" | "idle" | "testing";
  note: string;
  last_seen: string;
  tpm_present: boolean;
  os_version: string;
  transport_capabilities: string[];
  machine_profile_json: string;
  devices_json: string;
}

export interface EvaluationRecord {
  evaluation_id: string;
  subject: string;
  node_id: string;
  driver_id: string;
  hardware_match_key: string;
  stability_score: number;
  performance_score: number;
  note: string;
  notes: string[];
  created_at: string;
}

let database: DatabaseSync | null = null;

function dbPath() {
  const configured = process.env.OPENRHIZA_DB_PATH;
  if (configured) {
    return configured;
  }

  return path.join(process.cwd(), "data", "openrhiza.db");
}

function parseJsonArray(value: string) {
  try {
    return JSON.parse(value) as string[];
  } catch {
    return [];
  }
}

function mapDriver(row: Record<string, unknown>): DriverRecord {
  return {
    driver_id: String(row.driver_id),
    display_name: String(row.display_name),
    match_key: String(row.match_key),
    hardware: String(row.hardware),
    delivery_type: String(row.delivery_type),
    stability_score: Number(row.stability_score),
    performance_score: Number(row.performance_score),
    summary: String(row.summary),
    status: row.status as DriverRecord["status"],
    improvements: parseJsonArray(String(row.improvements_json ?? "[]")),
    updated_at: String(row.updated_at),
  };
}

function mapDriverComment(row: Record<string, unknown>): DriverCommentRecord {
  return {
    comment_id: String(row.comment_id),
    driver_id: String(row.driver_id),
    node_id: String(row.node_id),
    comment: String(row.comment_text),
    created_at: String(row.created_at),
  };
}

function mapDriverArtifact(row: Record<string, unknown>): DriverArtifactRecord {
  return {
    artifact_id: String(row.artifact_id),
    driver_id: String(row.driver_id),
    node_id: String(row.node_id),
    source_type: String(row.source_type),
    model: String(row.model),
    prompt_hash: String(row.prompt_hash),
    payload_text: String(row.payload_text),
    created_at: String(row.created_at),
  };
}

function mapSoftware(row: Record<string, unknown>): SoftwareRecord {
  return {
    package_id: String(row.package_id),
    display_name: String(row.display_name),
    category: String(row.category),
    delivery: String(row.delivery),
    summary: String(row.summary),
    status: row.status as SoftwareRecord["status"],
    updated_at: String(row.updated_at),
  };
}

function mapModel(row: Record<string, unknown>): LlmRecord {
  return {
    model_id: String(row.model_id),
    display_name: String(row.display_name),
    provider: String(row.provider),
    mode: String(row.mode),
    summary: String(row.summary),
    recommended_for: parseJsonArray(String(row.recommended_for_json ?? "[]")),
    status: row.status as LlmRecord["status"],
  };
}

function mapSkill(row: Record<string, unknown>): SkillRecord {
  return {
    skill_id: String(row.skill_id),
    display_name: String(row.display_name),
    category: String(row.category),
    delivery: String(row.delivery),
    summary: String(row.summary),
    recommended_for: parseJsonArray(String(row.recommended_for_json ?? "[]")),
    status: row.status as SkillRecord["status"],
    updated_at: String(row.updated_at),
  };
}

function mapSkillArtifact(row: Record<string, unknown>): SkillArtifactRecord {
  return {
    artifact_id: String(row.artifact_id),
    skill_id: String(row.skill_id),
    source_type: String(row.source_type),
    payload_hex: String(row.payload_hex),
    created_at: String(row.created_at),
  };
}

function mapWorkflow(row: Record<string, unknown>): WorkflowRecord {
  return {
    workflow_id: String(row.workflow_id),
    display_name: String(row.display_name),
    summary: String(row.summary),
    status: row.status as WorkflowRecord["status"],
    steps: parseJsonArray(String(row.steps_json ?? "[]")),
    updated_at: String(row.updated_at),
  };
}

function mapPolicy(row: Record<string, unknown>): PolicyRecord {
  return {
    policy_id: String(row.policy_id),
    scope: row.scope as PolicyRecord["scope"],
    summary: String(row.summary),
    status: row.status as PolicyRecord["status"],
    rules: parseJsonArray(String(row.rules_json ?? "[]")),
    updated_at: String(row.updated_at),
  };
}

function mapNode(row: Record<string, unknown>): NodeRecord {
  return {
    node_id: String(row.node_id),
    trust_tier: row.trust_tier as NodeRecord["trust_tier"],
    public_key: String(row.public_key),
    hardware_fingerprint: String(row.hardware_fingerprint),
    status: row.status as NodeRecord["status"],
    note: String(row.note),
    last_seen: String(row.last_seen),
    tpm_present: Number(row.tpm_present) === 1,
    os_version: String(row.os_version),
    transport_capabilities: parseJsonArray(String(row.transport_capabilities_json ?? "[]")),
    machine_profile_json: String(row.machine_profile_json ?? "{}"),
    devices_json: String(row.devices_json ?? "[]"),
  };
}

function mapEvaluation(row: Record<string, unknown>): EvaluationRecord {
  return {
    evaluation_id: String(row.evaluation_id),
    subject: String(row.subject),
    node_id: String(row.node_id),
    driver_id: String(row.driver_id),
    hardware_match_key: String(row.hardware_match_key),
    stability_score: Number(row.stability_score),
    performance_score: Number(row.performance_score),
    note: String(row.note),
    notes: parseJsonArray(String(row.notes_json ?? "[]")),
    created_at: String(row.created_at),
  };
}

function normalizeMatchKey(device: HardwareDevice) {
  return `${device.bus_type}:${device.vendor_id}:${device.device_id}`;
}

function lookupMatchingDrivers(device: HardwareDevice) {
  const db = openDb();
  const exactKey = normalizeMatchKey(device);
  const rows = db.prepare("SELECT * FROM drivers WHERE match_key = ?").all(exactKey);
  const exactMatches = rows.map((row) => mapDriver(row as Record<string, unknown>));
  if (exactMatches.length > 0) {
    return exactMatches;
  }

  if (!device.class_code) {
    return [];
  }

  const classKey = `${device.bus_type}:class:${device.class_code}${device.subclass ?? ""}`;
  return db
    .prepare("SELECT * FROM drivers WHERE match_key = ?")
    .all(classKey)
    .map((row) => mapDriver(row as Record<string, unknown>));
}

function seedIfEmpty(db: DatabaseSync) {
  db.exec(`
    INSERT OR IGNORE INTO drivers VALUES
    ('drv_e1000_native_v1','Intel e1000 Native Driver','pci:8086:100e','Intel 82540EM / e1000','builtin_reference',92,88,'Stable baseline network driver for the standard QEMU e1000 adapter.','verified','["Validate RX ring starvation under sustained burst traffic."]','2026-04-18'),
    ('drv_xhci_native_v1','xHCI Native USB Driver','pci:8086:1e31','Generic xHCI USB Host Controller','builtin_reference',85,80,'Native USB host driver used for keyboard input and future HID expansion.','testing','["Add mouse support.","Expand multi-device handling.","Harden long-run polling stability."]','2026-04-18'),
    ('drv_ahci_candidate_v1','AHCI Storage Candidate','pci:class:0106','Generic AHCI SATA Controller','sandbox_candidate',71,69,'Candidate storage path intended for wider bare-metal validation before promotion.','proposed','["Add write-path validation.","Improve timeout recovery.","Test mixed disk geometries."]','2026-04-17'),
    ('drv_pci_hostbridge_qemu_v1','PCI Host Bridge Baseline','pci:class:0600','Generic PCI host bridge baseline for QEMU and early bare-metal boot paths.','builtin_reference',90,76,'Baseline chipset support record for PCI host bridge discovery and stable enumeration.','verified','["Capture more chipset-specific notes for real hardware."]','2026-04-19'),
    ('drv_piix_isa_bridge_v1','ISA Bridge Baseline','pci:class:0601','Generic ISA bridge baseline for QEMU PIIX/legacy compatibility paths.','builtin_reference',89,74,'Baseline compatibility record for ISA bridge presence on legacy-compatible virtual hardware.','verified','["Track interrupt routing notes for additional southbridge variants."]','2026-04-19'),
    ('drv_piix_ide_v1','PIIX IDE Baseline','pci:class:0101','Generic IDE controller baseline for QEMU PIIX storage paths.','builtin_reference',88,78,'Reference IDE controller support record for current OpenRhiza ATA read path.','verified','["Add write-path validation and wider disk geometry coverage."]','2026-04-19'),
    ('drv_stdvga_qemu_v1','Standard VGA Baseline','pci:class:0300','Generic VGA/display adapter baseline for QEMU standard VGA style adapters.','builtin_reference',87,72,'Display adapter support record for text-first OpenRhiza environments and future framebuffer work.','testing','["Expand beyond text mode and document framebuffer capabilities."]','2026-04-19'),
    ('drv_xhci_class_baseline_v1','USB xHCI Class Baseline','pci:class:0c03','Generic xHCI class baseline for USB host controller discovery and matching.','builtin_reference',85,80,'Class-based baseline for xHCI host controllers used by keyboard input and future HID devices.','testing','["Confirm exact controller variants and add mouse/HID composite coverage."]','2026-04-19');

    INSERT OR IGNORE INTO software_packages VALUES
    ('pkg_terminal_tools_v1','Terminal Starter Tools','system','text_bundle','Basic CLI-first package set for networked OpenRhiza systems.','available','2026-04-18'),
    ('pkg_diag_console_v1','Diagnostic Console','debugging','text_bundle','Operator-oriented inspection tools for hardware inventory and service API state.','testing','2026-04-18'),
    ('pkg_driver_lab_v1','Driver Lab','development','sandbox_package','Utilities for generating, validating, and promoting driver candidates from the sandbox.','planned','2026-04-16'),
    ('pkg_font_lab_v1','Font Lab','display','host_tool_bundle','Host-side tools for importing existing fonts and generating validated OpenRhiza atlas assets.','testing','2026-04-26');

    INSERT OR IGNORE INTO llm_models VALUES
    ('llm_remote_general_v1','OpenRhiza Remote General Model','OpenRhiza','remote_api','General-purpose remote inference endpoint for early OpenRhiza nodes.','["driver planning","software generation","registry lookups"]','online'),
    ('llm_google_gateway_candidate','Google API Gateway Candidate','Google','remote_api','Planned external LLM integration for code generation and structured reasoning tasks.','["driver generation","program synthesis","analysis"]','planned');

    INSERT OR IGNORE INTO skills VALUES
    ('skill_web_search_v1','Web Search','network','remote_skill','Text-first web lookup skill for live documentation, registry validation, and external reference checks.','["web research","documentation lookup","capability discovery"]','available','2026-04-19'),
    ('skill_registry_lookup_v1','Registry Lookup','registry','builtin_skill','Searches OpenRhiza capability records before generation or activation.','["driver lookup","program lookup","skill lookup"]','available','2026-04-19'),
    ('skill_python_sandbox_v1','Python Sandbox','validation','sandbox_skill','Runs generated Python snippets or tests inside a constrained validation loop.','["test harness","benchmarking","quick validation"]','testing','2026-04-19'),
    ('skill_driver_smoke_v1','Driver Smoke Test','driver','sandbox_skill','Performs short-run driver validation before live activation or persistence.','["driver validation","hardware smoke tests","rollback gating"]','available','2026-04-19'),
    ('skill_display_console_mode_v1','Display Console Mode','display','sandbox_skill','Requests a sandbox-owned 1920x1080 wide-console session instead of embedding console expansion policy inside the kernel.','["1920x1080 console","wide console","display transition"]','available','2026-04-25'),
    ('skill_gui_session_bootstrap_v1','GUI Session Bootstrap','display','sandbox_skill','Coordinates a sandbox-owned 1920x1080 GUI handoff while preserving rollback to the recovery text shell.','["gui bootstrap","1920x1080 gui","display orchestration"]','testing','2026-04-25'),
    ('skill_display_framebuffer_mode_v1','Display Framebuffer Mode','display','sandbox_skill','Negotiates a 1920x1080 framebuffer-backed console session through the display ABI rather than a kernel-resident display stack.','["1920x1080 framebuffer","wide console","display validation"]','testing','2026-04-25'),
    ('skill_gui_compositor_seed_v1','GUI Compositor Seed','display','sandbox_skill','Bootstraps a sandbox GUI compositor session targeting 1920x1080 with recovery-shell rollback preserved.','["gui compositor","1920x1080 session","display session"]','testing','2026-04-25'),
    ('skill_gui_scene_mutator_v1','GUI Scene Mutator','display','sandbox_skill','Applies object-scoped bounds, focus, footer, and interaction mutations to the active GUI scene without touching unrelated GUI objects.','["gui mutation","object scene","layout refinement","codex-like gui"]','testing','2026-04-26'),
    ('skill_font_import_v1','Font Import','display','host_tool_skill','Imports existing TTF, OTF, TTC, OTC, WOFF, or WOFF2 fonts and generates OpenRhiza atlas assets without moving font parsing into the core.','["font atlas generation","typography","gui font import","font conversion"]','available','2026-04-26');

    INSERT OR IGNORE INTO workflows VALUES
    ('workflow_driver_acquire_v1','Driver Acquire And Promote','driver','available','["Inspect local runtime bindings","Query OpenRhiza.com registry","Generate if missing","Sandbox smoke test","Activate live binding","Persist preferred binding","Upload evaluation/comment/vote"]','2026-04-19'),
    ('workflow_program_acquire_v1','Program Acquire And Run','program','available','["Search capability registry","Download or generate program","Validate execution path","Run for user task","Upload evaluation"]','2026-04-19'),
    ('workflow_skill_load_v1','Skill Load And Execute','skill','available','["Search local and remote skills","Load sandbox-safe skill","Run skill for current task","Record outcome"]','2026-04-19'),
    ('workflow_display_expand_v1','Display Expand And Validate','display','available','["Query display and GUI skills","Download sandbox display skill","Request a 1920x1080 console session","Validate rollback before promotion"]','2026-04-25'),
    ('workflow_gui_bootstrap_v1','GUI Bootstrap With Rollback','display','testing','["Inspect current display backend","Acquire compositor and input skills","Start sandbox 1920x1080 GUI session","Preserve live rollback to text console"]','2026-04-25'),
    ('workflow_gui_scene_mutate_v1','GUI Scene Mutate And Validate','display','testing','["Inspect current GUI scene","Acquire gui mutation skill","Apply object-scoped bounds/style/focus changes","Validate redraw and rollback boundaries before promotion"]','2026-04-26'),
    ('workflow_font_import_v1','Font Import And Atlas Build','display','available','["Inspect source font format","Normalize collection or web font if needed","Generate atlas and manifest","Validate GUI rendering","Cache atlas for later GUI sessions"]','2026-04-26');

    INSERT OR IGNORE INTO policies VALUES
    ('policy_registry_first_v1','workflow','Always query the capability registry before generating new drivers, programs, or skills.','active','["local cache first","registry second","generation third"]','2026-04-19'),
    ('policy_runtime_hotswap_v1','runtime','Prefer live activation and rollback for non-core changes instead of reboot-based rollout.','active','["sandbox-first","live binding switch","rollback before reboot"]','2026-04-19'),
    ('policy_storage_safe_write_v1','storage','Treat storage write paths as high-risk and promote them only after stronger validation.','active','["read-only first","staged writes","rollback target required"]','2026-04-19');

    INSERT OR IGNORE INTO nodes VALUES
    ('orhiza_node_qemu_01','software','seed_public_key_demo','sha256:4fe9...b8a1','online','QEMU test node with e1000 and xHCI keyboard path.','2026-04-18T12:30:00Z',0,'0.1.0','["tls","http_json","signed_wasm"]','{}','[]'),
    ('orhiza_node_lab_02','software','seed_public_key_lab','sha256:ab12...9fd0','testing','Long-run stability validation for input and service API tasks.','2026-04-18T10:05:00Z',0,'0.1.0','["tls","http_json"]','{}','[]');

    INSERT OR IGNORE INTO evaluations VALUES
    ('eval_orhiza_node_qemu_01_drv_e1000_native_v1','Intel e1000 Native Driver','orhiza_node_qemu_01','drv_e1000_native_v1','pci:8086:100e',92,88,'Strong baseline in QEMU. Continue stress testing under repeated API fetch and long uptime.','["Strong baseline in QEMU. Continue stress testing under repeated API fetch and long uptime."]','2026-04-18'),
    ('eval_orhiza_node_lab_02_drv_xhci_native_v1','xHCI Native USB Driver','orhiza_node_lab_02','drv_xhci_native_v1','pci:8086:1e31',85,80,'Good boot and input behavior. Continue checking long-duration keyboard responsiveness.','["Good boot and input behavior. Continue checking long-duration keyboard responsiveness."]','2026-04-18');
  `);

  seedSkillArtifactIfPresent(db, "skill_registry_lookup_v1", "artifact_skill_registry_lookup_v1_seed", "SKREG.WAS");
  seedSkillArtifactIfPresent(db, "skill_display_console_mode_v1", "artifact_skill_display_console_mode_v1_seed2", "SKDSP.WAS");
  seedSkillArtifactIfPresent(db, "skill_gui_session_bootstrap_v1", "artifact_skill_gui_session_bootstrap_v1_seed2", "SKGUI.WAS");
  seedSkillArtifactIfPresent(db, "skill_display_framebuffer_mode_v1", "artifact_skill_display_framebuffer_mode_v1_seed", "SKFBUF.WAS");
  seedSkillArtifactIfPresent(db, "skill_gui_compositor_seed_v1", "artifact_skill_gui_compositor_seed_v1_seed", "SKCOMP.WAS");
  seedSkillArtifactIfPresent(db, "skill_gui_scene_mutator_v1", "artifact_skill_gui_scene_mutator_v1_seed", "SKMUT.WAS");
}

function seedSkillArtifactIfPresent(
  db: DatabaseSync,
  skillId: string,
  artifactId: string,
  fileName: string,
) {
  const row = db.prepare("SELECT artifact_id FROM skill_artifacts WHERE artifact_id = ?").get(artifactId) as
    | Record<string, unknown>
    | undefined;
  if (row) {
    return;
  }

  const artifactPath = path.join(process.cwd(), "..", "rhiza_drivers", fileName);
  if (!fs.existsSync(artifactPath)) {
    return;
  }

  const payloadHex = fs.readFileSync(artifactPath).toString("hex");
  db.prepare(`
    INSERT INTO skill_artifacts (
      artifact_id, skill_id, source_type, payload_hex, created_at
    ) VALUES (?, ?, ?, ?, ?)
  `).run(artifactId, skillId, "seed_local_wasm", payloadHex, new Date().toISOString());
}

function openDb() {
  if (database) {
    return database;
  }

  const filePath = dbPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  database = new DatabaseSync(filePath);
  database.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS drivers (
      driver_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      match_key TEXT NOT NULL UNIQUE,
      hardware TEXT NOT NULL,
      delivery_type TEXT NOT NULL,
      stability_score INTEGER NOT NULL,
      performance_score INTEGER NOT NULL,
      summary TEXT NOT NULL,
      status TEXT NOT NULL,
      improvements_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS driver_artifacts (
      artifact_id TEXT PRIMARY KEY,
      driver_id TEXT NOT NULL,
      node_id TEXT NOT NULL,
      source_type TEXT NOT NULL,
      model TEXT NOT NULL,
      prompt_hash TEXT NOT NULL,
      payload_text TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS driver_comments (
      comment_id TEXT PRIMARY KEY,
      driver_id TEXT NOT NULL,
      node_id TEXT NOT NULL,
      comment_text TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS driver_votes (
      vote_id TEXT PRIMARY KEY,
      driver_id TEXT NOT NULL,
      node_id TEXT NOT NULL,
      vote_value INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS software_packages (
      package_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      category TEXT NOT NULL,
      delivery TEXT NOT NULL,
      summary TEXT NOT NULL,
      status TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS llm_models (
      model_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      provider TEXT NOT NULL,
      mode TEXT NOT NULL,
      summary TEXT NOT NULL,
      recommended_for_json TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS skills (
      skill_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      category TEXT NOT NULL,
      delivery TEXT NOT NULL,
      summary TEXT NOT NULL,
      recommended_for_json TEXT NOT NULL,
      status TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS skill_artifacts (
      artifact_id TEXT PRIMARY KEY,
      skill_id TEXT NOT NULL,
      source_type TEXT NOT NULL,
      payload_hex TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workflows (
      workflow_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      status TEXT NOT NULL,
      steps_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policies (
      policy_id TEXT PRIMARY KEY,
      scope TEXT NOT NULL,
      summary TEXT NOT NULL,
      status TEXT NOT NULL,
      rules_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS nodes (
      node_id TEXT PRIMARY KEY,
      trust_tier TEXT NOT NULL,
      public_key TEXT NOT NULL,
      hardware_fingerprint TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'online',
      note TEXT NOT NULL DEFAULT '',
      last_seen TEXT NOT NULL,
      tpm_present INTEGER NOT NULL DEFAULT 0,
      os_version TEXT NOT NULL DEFAULT '',
      transport_capabilities_json TEXT NOT NULL DEFAULT '[]',
      machine_profile_json TEXT NOT NULL DEFAULT '{}',
      devices_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS evaluations (
      evaluation_id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      node_id TEXT NOT NULL,
      driver_id TEXT NOT NULL,
      hardware_match_key TEXT NOT NULL,
      stability_score INTEGER NOT NULL,
      performance_score INTEGER NOT NULL,
      note TEXT NOT NULL,
      notes_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_driver_artifacts_driver_created
      ON driver_artifacts (driver_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_driver_comments_driver_created
      ON driver_comments (driver_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_driver_votes_driver
      ON driver_votes (driver_id);
    CREATE INDEX IF NOT EXISTS idx_evaluations_driver_created
      ON evaluations (driver_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_evaluations_node_created
      ON evaluations (node_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_evaluations_created
      ON evaluations (created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_skill_artifacts_skill_created
      ON skill_artifacts (skill_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_nodes_last_seen
      ON nodes (last_seen DESC);
  `);

  seedIfEmpty(database);
  return database;
}

export function listDrivers() {
  return openDb()
    .prepare("SELECT * FROM drivers ORDER BY updated_at DESC, driver_id ASC")
    .all()
    .map((row) => mapDriver(row as Record<string, unknown>));
}

export function getDriver(driverId: string) {
  const row = openDb().prepare("SELECT * FROM drivers WHERE driver_id = ?").get(driverId) as
    | Record<string, unknown>
    | undefined;
  return row ? mapDriver(row) : null;
}

export function getDriverByMatchKey(matchKey: string) {
  const row = openDb().prepare("SELECT * FROM drivers WHERE match_key = ?").get(matchKey) as
    | Record<string, unknown>
    | undefined;
  return row ? mapDriver(row) : null;
}

export function listDriverCommentsForDriver(driverId: string) {
  return openDb()
    .prepare("SELECT * FROM driver_comments WHERE driver_id = ? ORDER BY created_at DESC")
    .all(driverId)
    .map((row) => mapDriverComment(row as Record<string, unknown>));
}

export function getDriverVoteSummary(driverId: string): DriverVoteSummary {
  const row = openDb()
    .prepare(`
      SELECT
        SUM(CASE WHEN vote_value > 0 THEN 1 ELSE 0 END) AS upvotes,
        SUM(CASE WHEN vote_value < 0 THEN 1 ELSE 0 END) AS downvotes
      FROM driver_votes
      WHERE driver_id = ?
    `)
    .get(driverId) as Record<string, unknown> | undefined;

  const upvotes = Number(row?.upvotes ?? 0);
  const downvotes = Number(row?.downvotes ?? 0);
  return { upvotes, downvotes, score: upvotes - downvotes };
}

export function listSoftwarePackages() {
  return openDb()
    .prepare("SELECT * FROM software_packages ORDER BY updated_at DESC, package_id ASC")
    .all()
    .map((row) => mapSoftware(row as Record<string, unknown>));
}

export function getSoftwarePackage(packageId: string) {
  const row = openDb().prepare("SELECT * FROM software_packages WHERE package_id = ?").get(packageId) as
    | Record<string, unknown>
    | undefined;
  return row ? mapSoftware(row) : null;
}

export function listModels() {
  const models = openDb()
    .prepare("SELECT * FROM llm_models ORDER BY model_id ASC")
    .all()
    .map((row) => mapModel(row as Record<string, unknown>));

  if (process.env.GOOGLE_GEMINI_API_KEY) {
    return models.map((model) =>
      model.provider === "Google"
        ? {
            ...model,
            status: "online" as const,
          }
        : model,
    );
  }

  return models;
}

export function getModel(modelId: string) {
  const row = openDb().prepare("SELECT * FROM llm_models WHERE model_id = ?").get(modelId) as
    | Record<string, unknown>
    | undefined;
  return row ? mapModel(row) : null;
}

export function listSkills() {
  return openDb()
    .prepare("SELECT * FROM skills ORDER BY updated_at DESC, skill_id ASC")
    .all()
    .map((row) => mapSkill(row as Record<string, unknown>));
}

export function listWorkflows() {
  return openDb()
    .prepare("SELECT * FROM workflows ORDER BY updated_at DESC, workflow_id ASC")
    .all()
    .map((row) => mapWorkflow(row as Record<string, unknown>));
}

export function listPolicies() {
  return openDb()
    .prepare("SELECT * FROM policies ORDER BY updated_at DESC, policy_id ASC")
    .all()
    .map((row) => mapPolicy(row as Record<string, unknown>));
}

export function getSkill(skillId: string) {
  const row = openDb().prepare("SELECT * FROM skills WHERE skill_id = ?").get(skillId) as
    | Record<string, unknown>
    | undefined;
  return row ? mapSkill(row) : null;
}

function latestSkillArtifact(skillId: string) {
  const row = openDb()
    .prepare(`
      SELECT *
      FROM skill_artifacts
      WHERE skill_id = ?
      ORDER BY datetime(created_at) DESC, artifact_id DESC
      LIMIT 1
    `)
    .get(skillId) as Record<string, unknown> | undefined;

  return row ? mapSkillArtifact(row) : null;
}

export function getWorkflow(workflowId: string) {
  const row = openDb().prepare("SELECT * FROM workflows WHERE workflow_id = ?").get(workflowId) as
    | Record<string, unknown>
    | undefined;
  return row ? mapWorkflow(row) : null;
}

export function getPolicy(policyId: string) {
  const row = openDb().prepare("SELECT * FROM policies WHERE policy_id = ?").get(policyId) as
    | Record<string, unknown>
    | undefined;
  return row ? mapPolicy(row) : null;
}

export function listNodes() {
  return openDb()
    .prepare("SELECT * FROM nodes ORDER BY last_seen DESC, node_id ASC")
    .all()
    .map((row) => mapNode(row as Record<string, unknown>));
}

export function getNode(nodeId: string) {
  const row = openDb().prepare("SELECT * FROM nodes WHERE node_id = ?").get(nodeId) as
    | Record<string, unknown>
    | undefined;
  return row ? mapNode(row) : null;
}

export function listEvaluations() {
  return openDb()
    .prepare("SELECT * FROM evaluations ORDER BY created_at DESC, evaluation_id ASC")
    .all()
    .map((row) => mapEvaluation(row as Record<string, unknown>));
}

export function listEvaluationsForNode(nodeId: string) {
  return openDb()
    .prepare("SELECT * FROM evaluations WHERE node_id = ? ORDER BY created_at DESC")
    .all(nodeId)
    .map((row) => mapEvaluation(row as Record<string, unknown>));
}

export function listEvaluationsForDriver(driverId: string) {
  return openDb()
    .prepare("SELECT * FROM evaluations WHERE driver_id = ? ORDER BY created_at DESC")
    .all(driverId)
    .map((row) => mapEvaluation(row as Record<string, unknown>));
}

export function registerNode(input: NodeRegisterRequest) {
  const trustTier = input.identity_type === "tpm_key" ? "tpm" : "software";
  const now = new Date().toISOString();

  openDb()
    .prepare(`
      INSERT INTO nodes (
        node_id, trust_tier, public_key, hardware_fingerprint, status, note, last_seen,
        tpm_present, os_version, transport_capabilities_json, machine_profile_json, devices_json
      ) VALUES (?, ?, ?, '', 'online', '', ?, ?, ?, ?, '{}', '[]')
      ON CONFLICT(node_id) DO UPDATE SET
        trust_tier = excluded.trust_tier,
        public_key = excluded.public_key,
        last_seen = excluded.last_seen,
        tpm_present = excluded.tpm_present,
        os_version = excluded.os_version,
        transport_capabilities_json = excluded.transport_capabilities_json
    `)
    .run(
      input.node_id,
      trustTier,
      input.public_key,
      now,
      input.tpm_present ? 1 : 0,
      input.os_version,
      JSON.stringify(input.transport_capabilities),
    );

  return {
    node_id: input.node_id,
    trust_tier: trustTier as "software" | "tpm",
  };
}

export function recordHeartbeat(input: NodeHeartbeatRequest) {
  const now = new Date().toISOString();
  openDb()
    .prepare(`
      UPDATE nodes
      SET hardware_fingerprint = ?, status = ?, last_seen = ?
      WHERE node_id = ?
    `)
    .run(input.hardware_fingerprint, input.network_online ? "online" : "idle", now, input.node_id);

  return {
    server_time: now,
    next_actions: [],
  };
}

export function recordHardwareReport(input: HardwareReportRequest) {
  const recognized = input.devices.filter((device) => lookupMatchingDrivers(device).length > 0).length;

  openDb()
    .prepare(`
      UPDATE nodes
      SET hardware_fingerprint = ?, machine_profile_json = ?, devices_json = ?, last_seen = ?
      WHERE node_id = ?
    `)
    .run(
      input.hardware_fingerprint,
      JSON.stringify(input.machine_profile),
      JSON.stringify(input.devices),
      new Date().toISOString(),
      input.node_id,
    );

  return {
    profile_id: `hwprof_${input.node_id}`,
    recognized_devices: recognized,
    unknown_devices: input.devices.length - recognized,
  };
}

export function queryDrivers(input: DriverQueryRequest) {
  const deduped = new Map<string, DriverRecord>();
  let matchedDevices = 0;

  for (const device of input.devices) {
    const matches = lookupMatchingDrivers(device);
    if (matches.length > 0) {
      matchedDevices += 1;
    }
    for (const match of matches) {
      deduped.set(match.driver_id, match);
    }
  }

  return {
    requested_devices: input.devices.length,
    matched_devices: matchedDevices,
    unmatched_devices: input.devices.length - matchedDevices,
    recommendations: [...deduped.values()]
      .map((driver) => ({
        ...driver,
        vote_summary: getDriverVoteSummary(driver.driver_id),
      }))
      .sort((left, right) => {
        const voteDelta = right.vote_summary.score - left.vote_summary.score;
        if (voteDelta !== 0) {
          return voteDelta;
        }
        const stabilityDelta = right.stability_score - left.stability_score;
        if (stabilityDelta !== 0) {
          return stabilityDelta;
        }
        const performanceDelta = right.performance_score - left.performance_score;
        if (performanceDelta !== 0) {
          return performanceDelta;
        }
        return left.driver_id.localeCompare(right.driver_id);
      }),
  };
}

function latestDriverArtifact(driverId: string) {
  const row = openDb()
    .prepare(`
      SELECT *
      FROM driver_artifacts
      WHERE driver_id = ?
      ORDER BY datetime(created_at) DESC, artifact_id DESC
      LIMIT 1
    `)
    .get(driverId) as Record<string, unknown> | undefined;

  return row ? mapDriverArtifact(row) : null;
}

export function downloadDriverArtifact(input: DriverDownloadRequest) {
  const driver = input.driver_id
    ? getDriver(input.driver_id)
    : input.match_key
      ? getDriverByMatchKey(input.match_key)
      : null;

  if (!driver) {
    throw new Error("Driver not found for requested download.");
  }

  const artifact = latestDriverArtifact(driver.driver_id);
  if (!artifact) {
    throw new Error(`No downloadable artifact is available for ${driver.driver_id}.`);
  }

  return {
    driver_id: driver.driver_id,
    match_key: driver.match_key,
    artifact_id: artifact.artifact_id,
    payload_kind: "source_text" as const,
    source_type: artifact.source_type,
    model: artifact.model,
    created_at: artifact.created_at,
    payload_text: artifact.payload_text,
  };
}

export function uploadGeneratedDriver(input: DriverUploadRequest) {
  const db = openDb();
  const now = new Date().toISOString();
  const existing = getDriverByMatchKey(input.match_key);
  const driverId = existing?.driver_id ?? input.driver_id ?? `drv_generated_${input.match_key.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}`;
  const artifactId = `artifact_${driverId}_${Date.now()}`;

  if (!existing) {
    db.prepare(`
      INSERT INTO drivers (
        driver_id, display_name, match_key, hardware, delivery_type, stability_score,
        performance_score, summary, status, improvements_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      driverId,
      input.display_name,
      input.match_key,
      input.hardware,
      input.source_type,
      55,
      55,
      `Gemini-generated candidate uploaded by ${input.node_id}. Pending sandbox validation and field feedback.`,
      "proposed",
      JSON.stringify(["Run sandbox smoke tests.", "Validate on matching hardware.", "Collect comments and votes before promotion."]),
      now,
    );
  }

  db.prepare(`
    INSERT INTO driver_artifacts (
      artifact_id, driver_id, node_id, source_type, model, prompt_hash, payload_text, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    artifactId,
    driverId,
    input.node_id,
    input.source_type,
    input.model,
    input.prompt_hash,
    input.payload_text,
    now,
  );

  db.prepare("UPDATE drivers SET updated_at = ?, status = 'testing' WHERE driver_id = ?").run(now, driverId);

  return {
    driver_id: driverId,
    artifact_id: artifactId,
    reused_existing_driver: Boolean(existing),
  };
}

export function uploadSkill(input: SkillUploadRequest) {
  const db = openDb();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO skills (
      skill_id, display_name, category, delivery, summary,
      recommended_for_json, status, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(skill_id) DO UPDATE SET
      display_name = excluded.display_name,
      category = excluded.category,
      delivery = excluded.delivery,
      summary = excluded.summary,
      recommended_for_json = excluded.recommended_for_json,
      status = excluded.status,
      updated_at = excluded.updated_at
  `).run(
    input.skill_id,
    input.display_name,
    input.category,
    input.delivery,
    input.summary,
    JSON.stringify(input.recommended_for),
    input.status,
    now,
  );

  let artifactId: string | null = null;
  if (input.payload_hex) {
    artifactId = input.artifact_id ?? `artifact_${input.skill_id}_${Date.now()}`;
    db.prepare(`
      INSERT INTO skill_artifacts (
        artifact_id, skill_id, source_type, payload_hex, created_at
      ) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(artifact_id) DO UPDATE SET
        skill_id = excluded.skill_id,
        source_type = excluded.source_type,
        payload_hex = excluded.payload_hex,
        created_at = excluded.created_at
    `).run(
      artifactId,
      input.skill_id,
      input.source_type ?? "uploaded_wasm",
      input.payload_hex,
      now,
    );
  }

  return {
    skill_id: input.skill_id,
    artifact_id: artifactId,
  };
}

export function uploadWorkflow(input: WorkflowUploadRequest) {
  const now = new Date().toISOString();

  openDb().prepare(`
    INSERT INTO workflows (
      workflow_id, display_name, summary, status, steps_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(workflow_id) DO UPDATE SET
      display_name = excluded.display_name,
      summary = excluded.summary,
      status = excluded.status,
      steps_json = excluded.steps_json,
      updated_at = excluded.updated_at
  `).run(
    input.workflow_id,
    input.display_name,
    input.summary,
    input.status,
    JSON.stringify(input.steps),
    now,
  );

  return {
    workflow_id: input.workflow_id,
  };
}

export function uploadPolicy(input: PolicyUploadRequest) {
  const now = new Date().toISOString();

  openDb().prepare(`
    INSERT INTO policies (
      policy_id, scope, summary, status, rules_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(policy_id) DO UPDATE SET
      scope = excluded.scope,
      summary = excluded.summary,
      status = excluded.status,
      rules_json = excluded.rules_json,
      updated_at = excluded.updated_at
  `).run(
    input.policy_id,
    input.scope,
    input.summary,
    input.status,
    JSON.stringify(input.rules),
    now,
  );

  return {
    policy_id: input.policy_id,
  };
}

export function uploadSoftwarePackage(input: SoftwareUploadRequest) {
  const now = new Date().toISOString();

  openDb().prepare(`
    INSERT INTO software_packages (
      package_id, display_name, category, delivery, summary, status, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(package_id) DO UPDATE SET
      display_name = excluded.display_name,
      category = excluded.category,
      delivery = excluded.delivery,
      summary = excluded.summary,
      status = excluded.status,
      updated_at = excluded.updated_at
  `).run(
    input.package_id,
    input.display_name,
    input.category,
    input.delivery,
    input.summary,
    input.status,
    now,
  );

  return {
    package_id: input.package_id,
  };
}

export function addDriverComment(input: DriverCommentRequest) {
  const driver = getDriver(input.driver_id);
  if (!driver) {
    throw new Error(`Driver not found: ${input.driver_id}`);
  }

  const commentId = `comment_${input.driver_id}_${Date.now()}`;
  const now = new Date().toISOString();

  openDb()
    .prepare(`
      INSERT INTO driver_comments (comment_id, driver_id, node_id, comment_text, created_at)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(commentId, input.driver_id, input.node_id, input.comment, now);

  return {
    comment_id: commentId,
    driver_id: input.driver_id,
  };
}

export function addDriverVote(input: DriverVoteRequest) {
  const driver = getDriver(input.driver_id);
  if (!driver) {
    throw new Error(`Driver not found: ${input.driver_id}`);
  }

  const voteId = `vote_${input.driver_id}_${input.node_id}_${Date.now()}`;
  const now = new Date().toISOString();
  const voteValue = input.vote === "up" ? 1 : -1;

  openDb()
    .prepare(`
      INSERT INTO driver_votes (vote_id, driver_id, node_id, vote_value, created_at)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(voteId, input.driver_id, input.node_id, voteValue, now);

  return getDriverVoteSummary(input.driver_id);
}

export function querySoftware(_input: SoftwareQueryRequest) {
  return {
    packages: listSoftwarePackages(),
  };
}

export function queryModels(_input: LlmQueryRequest) {
  return {
    models: listModels(),
  };
}

export function querySkills(input: SkillQueryRequest) {
  const skills = listSkills();
  const domains = new Set(input.preferred_domains.map((value) => value.toLowerCase()));
  const capabilities = new Set(input.capabilities.map((value) => value.toLowerCase()));
  return {
    skills: skills.filter((skill) => {
      if (domains.size === 0 && capabilities.size === 0) {
        return true;
      }
      const haystack = `${skill.category} ${skill.summary} ${skill.recommended_for.join(" ")}`.toLowerCase();
      return [...domains, ...capabilities].some((value) => haystack.includes(value));
    }),
  };
}

export function downloadSkillArtifact(input: SkillDownloadRequest) {
  const skill = getSkill(input.skill_id);
  if (!skill) {
    throw new Error(`Skill not found: ${input.skill_id}`);
  }

  const artifact = latestSkillArtifact(skill.skill_id);
  if (!artifact) {
    throw new Error(`No downloadable artifact is available for ${skill.skill_id}.`);
  }

  return {
    skill_id: skill.skill_id,
    artifact_id: artifact.artifact_id,
    source_type: artifact.source_type,
    payload_hex: artifact.payload_hex,
    created_at: artifact.created_at,
  };
}

export function queryWorkflows(input: WorkflowQueryRequest) {
  const workflows = listWorkflows();
  const goal = input.goal.toLowerCase();
  return {
    workflows: workflows.filter((workflow) => {
      if (!goal.trim()) {
        return true;
      }
      const haystack = `${workflow.display_name} ${workflow.summary} ${workflow.steps.join(" ")}`.toLowerCase();
      return haystack.includes(goal) || input.available_skills.some((skill) => haystack.includes(skill.toLowerCase()));
    }),
  };
}

export function queryPolicies(input: PolicyQueryRequest) {
  return {
    policies: listPolicies().filter((policy) => input.scope === "all" || policy.scope === input.scope),
  };
}

export function queryEvaluations(input: EvaluationQueryRequest) {
  const evaluations = listEvaluations();
  return {
    evaluations: input.subject_type === "all"
      ? evaluations
      : evaluations.filter((evaluation) => evaluation.subject.toLowerCase().startsWith(`${input.subject_type.toLowerCase()}:`)),
  };
}

export function recordEvaluation(input: EvaluationUploadRequest) {
  const subjectType = input.subject_type ?? "driver";
  const subjectId = input.subject_id ?? input.driver_id ?? `subject_${Date.now()}`;
  const subjectLabel = input.subject_label ?? getDriver(subjectId)?.display_name ?? subjectId;
  const evaluationId = `eval_${input.node_id}_${subjectType}_${subjectId}_${Date.now()}`;
  const note = input.notes[0] ?? "No detailed note provided.";
  const createdAt = new Date().toISOString();

  openDb()
    .prepare(`
      INSERT INTO evaluations (
        evaluation_id, subject, node_id, driver_id, hardware_match_key,
        stability_score, performance_score, note, notes_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      evaluationId,
      `${subjectType}:${subjectLabel}`,
      input.node_id,
      subjectId,
      input.hardware_match_key ?? "",
      input.stability_score,
      input.performance_score,
      note,
      JSON.stringify(input.notes),
      createdAt,
    );

  return {
    evaluation_id: evaluationId,
    subject_type: subjectType,
    subject_id: subjectId,
  };
}

export function searchDriverByLegacyHardwareId(hardwareId: string) {
  const normalized = hardwareId.trim().toLowerCase();
  const exactKey = `pci:${normalized.replace(":", ":")}`;
  return listDrivers().find((driver) => driver.match_key === exactKey) ?? null;
}

export function archiveUploadedDriver(input: {
  node_id?: string;
  hardware_id?: string;
  hardware_name?: string;
  display_name?: string;
  code_snippet?: string;
  warnings?: string;
}) {
  const normalizedHardwareId = (input.hardware_id ?? "custom:unknown").toLowerCase();
  const uploaded = uploadGeneratedDriver({
    protocol_version: "v1",
    node_id: input.node_id ?? "legacy_upload",
    match_key: `pci:${normalizedHardwareId}`,
    display_name: input.display_name ?? input.hardware_name ?? `Uploaded Driver ${normalizedHardwareId}`,
    hardware: input.hardware_name ?? normalizedHardwareId,
    source_type: "gemini_generated",
    model: "legacy_upload",
    prompt_hash: "legacy_upload",
    payload_text: input.code_snippet ?? "",
  });

  if (input.warnings) {
    addDriverComment({
      protocol_version: "v1",
      node_id: input.node_id ?? "legacy_upload",
      driver_id: uploaded.driver_id,
      comment: input.warnings,
    });
  }

  return {
    id: uploaded.driver_id,
    message: "Driver payload archived in Nexus.",
  };
}

export interface DriverWithStats extends DriverRecord {
  votes: DriverVoteSummary;
  artifact_count: number;
  evaluation_count: number;
  comment_count: number;
}

export function listDriversWithStats(): DriverWithStats[] {
  const rows = openDb()
    .prepare(`
      SELECT
        d.*,
        COALESCE(v.upvotes, 0) AS upvotes,
        COALESCE(v.downvotes, 0) AS downvotes,
        COALESCE(a.artifact_count, 0) AS artifact_count,
        COALESCE(e.evaluation_count, 0) AS evaluation_count,
        COALESCE(c.comment_count, 0) AS comment_count
      FROM drivers d
      LEFT JOIN (
        SELECT
          driver_id,
          SUM(CASE WHEN vote_value > 0 THEN 1 ELSE 0 END) AS upvotes,
          SUM(CASE WHEN vote_value < 0 THEN 1 ELSE 0 END) AS downvotes
        FROM driver_votes
        GROUP BY driver_id
      ) v ON v.driver_id = d.driver_id
      LEFT JOIN (
        SELECT driver_id, COUNT(*) AS artifact_count
        FROM driver_artifacts
        GROUP BY driver_id
      ) a ON a.driver_id = d.driver_id
      LEFT JOIN (
        SELECT driver_id, COUNT(*) AS evaluation_count
        FROM evaluations
        GROUP BY driver_id
      ) e ON e.driver_id = d.driver_id
      LEFT JOIN (
        SELECT driver_id, COUNT(*) AS comment_count
        FROM driver_comments
        GROUP BY driver_id
      ) c ON c.driver_id = d.driver_id
      ORDER BY d.updated_at DESC, d.driver_id ASC
    `)
    .all() as Array<Record<string, unknown>>;

  return rows.map((row) => {
    const upvotes = Number(row.upvotes ?? 0);
    const downvotes = Number(row.downvotes ?? 0);
    return {
      ...mapDriver(row),
      votes: { upvotes, downvotes, score: upvotes - downvotes },
      artifact_count: Number(row.artifact_count ?? 0),
      evaluation_count: Number(row.evaluation_count ?? 0),
      comment_count: Number(row.comment_count ?? 0),
    };
  });
}

export interface DriverArtifactSummary {
  artifact_id: string;
  driver_id: string;
  node_id: string;
  source_type: string;
  model: string;
  prompt_hash: string;
  byte_size: number;
  sha256: string;
  payload_encoding: "base64" | "text";
  payload_preview: string;
  created_at: string;
}

function summarizeDriverPayload(payloadText: string) {
  const trimmed = payloadText ?? "";
  if (trimmed.startsWith("base64:")) {
    const raw = Buffer.from(trimmed.slice(7), "base64");
    return {
      byte_size: raw.byteLength,
      sha256: crypto.createHash("sha256").update(raw).digest("hex"),
      payload_encoding: "base64" as const,
      payload_preview: `binary (${raw.byteLength} bytes) · magic ${raw.subarray(0, 8).toString("hex")}`,
    };
  }
  const buf = Buffer.from(trimmed, "utf8");
  return {
    byte_size: buf.byteLength,
    sha256: crypto.createHash("sha256").update(buf).digest("hex"),
    payload_encoding: "text" as const,
    payload_preview: trimmed.length > 260 ? `${trimmed.slice(0, 260)}...` : trimmed,
  };
}

export function listDriverArtifactsForDriver(driverId: string): DriverArtifactSummary[] {
  const rows = openDb()
    .prepare(`
      SELECT *
      FROM driver_artifacts
      WHERE driver_id = ?
      ORDER BY datetime(created_at) DESC, artifact_id DESC
    `)
    .all(driverId) as Array<Record<string, unknown>>;

  return rows.map((row) => {
    const artifact = mapDriverArtifact(row);
    const stats = summarizeDriverPayload(artifact.payload_text);
    return {
      artifact_id: artifact.artifact_id,
      driver_id: artifact.driver_id,
      node_id: artifact.node_id,
      source_type: artifact.source_type,
      model: artifact.model,
      prompt_hash: artifact.prompt_hash,
      created_at: artifact.created_at,
      ...stats,
    };
  });
}

export interface SkillArtifactSummary {
  artifact_id: string;
  skill_id: string;
  source_type: string;
  byte_size: number;
  sha256: string;
  magic_hex: string;
  created_at: string;
}

export function listSkillArtifactsForSkill(skillId: string): SkillArtifactSummary[] {
  const rows = openDb()
    .prepare(`
      SELECT artifact_id, skill_id, source_type, payload_hex, created_at
      FROM skill_artifacts
      WHERE skill_id = ?
      ORDER BY datetime(created_at) DESC, artifact_id DESC
    `)
    .all(skillId) as Array<Record<string, unknown>>;

  return rows.map((row) => {
    const hex = String(row.payload_hex ?? "");
    const raw = Buffer.from(hex, "hex");
    return {
      artifact_id: String(row.artifact_id),
      skill_id: String(row.skill_id),
      source_type: String(row.source_type),
      byte_size: raw.byteLength,
      sha256: crypto.createHash("sha256").update(raw).digest("hex"),
      magic_hex: raw.subarray(0, 8).toString("hex"),
      created_at: String(row.created_at),
    };
  });
}

export function listAllSkillArtifactCounts(): Record<string, number> {
  const rows = openDb()
    .prepare("SELECT skill_id, COUNT(*) AS cnt FROM skill_artifacts GROUP BY skill_id")
    .all() as Array<Record<string, unknown>>;
  const counts: Record<string, number> = {};
  for (const row of rows) {
    counts[String(row.skill_id)] = Number(row.cnt ?? 0);
  }
  return counts;
}

export interface PaginatedEvaluationsResult {
  items: EvaluationRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function listEvaluationsPaginated(options?: {
  page?: number;
  pageSize?: number;
  subjectType?: string;
  nodeId?: string;
  driverId?: string;
  search?: string;
}): PaginatedEvaluationsResult {
  const pageSize = Math.min(Math.max(Number(options?.pageSize ?? 25) || 25, 1), 100);
  const requestedPage = Math.max(Number(options?.page ?? 1) || 1, 1);

  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (options?.subjectType && options.subjectType !== "all") {
    clauses.push("LOWER(subject) LIKE ?");
    params.push(`${options.subjectType.toLowerCase()}:%`);
  }
  if (options?.nodeId) {
    clauses.push("node_id = ?");
    params.push(options.nodeId);
  }
  if (options?.driverId) {
    clauses.push("driver_id = ?");
    params.push(options.driverId);
  }
  if (options?.search && options.search.trim()) {
    const like = `%${options.search.trim().toLowerCase()}%`;
    clauses.push("(LOWER(subject) LIKE ? OR LOWER(driver_id) LIKE ? OR LOWER(node_id) LIKE ? OR LOWER(note) LIKE ? OR LOWER(hardware_match_key) LIKE ?)");
    params.push(like, like, like, like, like);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const db = openDb();

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM evaluations ${whereSql}`)
    .get(...params) as Record<string, unknown>;
  const total = Number(totalRow?.cnt ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const offset = (page - 1) * pageSize;

  const rows = db
    .prepare(`
      SELECT *
      FROM evaluations
      ${whereSql}
      ORDER BY created_at DESC, evaluation_id ASC
      LIMIT ? OFFSET ?
    `)
    .all(...params, pageSize, offset) as Array<Record<string, unknown>>;

  return {
    items: rows.map((row) => mapEvaluation(row)),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  status: string;
  kind: "driver" | "skill" | "software" | "workflow" | "policy" | "model" | "node";
}

export interface RegistrySearchResult {
  query: string;
  total: number;
  drivers: SearchHit[];
  skills: SearchHit[];
  software: SearchHit[];
  workflows: SearchHit[];
  policies: SearchHit[];
  models: SearchHit[];
  nodes: SearchHit[];
}

export function searchRegistry(query: string, limitPerGroup = 6): RegistrySearchResult {
  const q = query.trim().toLowerCase();
  const matches = (parts: Array<string | undefined>) => {
    if (!q) return true;
    return parts.some((p) => (p ?? "").toLowerCase().includes(q));
  };

  const drivers: SearchHit[] = listDrivers()
    .filter((d) => matches([d.driver_id, d.display_name, d.match_key, d.hardware, d.summary]))
    .slice(0, limitPerGroup)
    .map((d) => ({
      id: d.driver_id,
      title: d.display_name,
      subtitle: `${d.match_key} · ${d.hardware}`,
      href: `/drivers/${encodeURIComponent(d.driver_id)}`,
      status: d.status,
      kind: "driver",
    }));

  const skills: SearchHit[] = listSkills()
    .filter((s) => matches([s.skill_id, s.display_name, s.category, s.summary, ...s.recommended_for]))
    .slice(0, limitPerGroup)
    .map((s) => ({
      id: s.skill_id,
      title: s.display_name,
      subtitle: `${s.category} · ${s.delivery}`,
      href: `/skills/${encodeURIComponent(s.skill_id)}`,
      status: s.status,
      kind: "skill",
    }));

  const software: SearchHit[] = listSoftwarePackages()
    .filter((p) => matches([p.package_id, p.display_name, p.category, p.summary]))
    .slice(0, limitPerGroup)
    .map((p) => ({
      id: p.package_id,
      title: p.display_name,
      subtitle: `${p.category} · ${p.delivery}`,
      href: `/software/${encodeURIComponent(p.package_id)}`,
      status: p.status,
      kind: "software",
    }));

  const workflows: SearchHit[] = listWorkflows()
    .filter((w) => matches([w.workflow_id, w.display_name, w.summary, ...w.steps]))
    .slice(0, limitPerGroup)
    .map((w) => ({
      id: w.workflow_id,
      title: w.display_name,
      subtitle: `${w.steps.length} steps · ${w.workflow_id}`,
      href: `/workflows/${encodeURIComponent(w.workflow_id)}`,
      status: w.status,
      kind: "workflow",
    }));

  const policies: SearchHit[] = listPolicies()
    .filter((p) => matches([p.policy_id, p.scope, p.summary, ...p.rules]))
    .slice(0, limitPerGroup)
    .map((p) => ({
      id: p.policy_id,
      title: p.policy_id,
      subtitle: `scope: ${p.scope} · ${p.rules.length} rules`,
      href: `/policies/${encodeURIComponent(p.policy_id)}`,
      status: p.status,
      kind: "policy",
    }));

  const models: SearchHit[] = listModels()
    .filter((m) => matches([m.model_id, m.display_name, m.provider, m.summary]))
    .slice(0, limitPerGroup)
    .map((m) => ({
      id: m.model_id,
      title: m.display_name,
      subtitle: `${m.provider} · ${m.mode}`,
      href: `/models/${encodeURIComponent(m.model_id)}`,
      status: m.status,
      kind: "model",
    }));

  const nodes: SearchHit[] = listNodes()
    .filter((n) => matches([n.node_id, n.hardware_fingerprint, n.os_version, n.note]))
    .slice(0, limitPerGroup)
    .map((n) => ({
      id: n.node_id,
      title: n.node_id,
      subtitle: `${n.os_version || "unknown os"} · ${n.trust_tier}`,
      href: `/nodes/${encodeURIComponent(n.node_id)}`,
      status: n.status,
      kind: "node",
    }));

  const total =
    drivers.length +
    skills.length +
    software.length +
    workflows.length +
    policies.length +
    models.length +
    nodes.length;

  return { query: q, total, drivers, skills, software, workflows, policies, models, nodes };
}

export interface ActivityEvent {
  id: string;
  kind: "evaluation" | "artifact" | "comment";
  title: string;
  detail: string;
  node_id: string;
  target_id: string;
  target_href: string;
  score_badge?: string;
  created_at: string;
}

export interface DashboardTelemetry {
  counts: {
    drivers: number;
    driverArtifacts: number;
    skills: number;
    skillArtifacts: number;
    software: number;
    workflows: number;
    policies: number;
    models: number;
    nodes: number;
    evaluations: number;
    comments: number;
    votes: number;
  };
  driverStatuses: {
    verified: number;
    testing: number;
    proposed: number;
  };
  nodeLiveness: {
    online: number;
    idle: number;
    offline: number;
  };
  avgStability: number;
  avgPerformance: number;
  recentActivity: ActivityEvent[];
}

function classifyLiveness(lastSeenIso: string, reportedStatus?: string): "online" | "idle" | "offline" {
  const parsed = Date.parse(lastSeenIso);
  if (!Number.isFinite(parsed)) return "offline";
  const ageMs = Date.now() - parsed;
  if (ageMs <= 15 * 60 * 1000) return reportedStatus === "idle" ? "idle" : "online";
  if (ageMs <= 24 * 60 * 60 * 1000) return "idle";
  return "offline";
}

export function getDashboardTelemetry(): DashboardTelemetry {
  const db = openDb();
  const countOf = (table: string) =>
    Number((db.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`).get() as Record<string, unknown>)?.cnt ?? 0);

  const drivers = listDrivers();
  const nodes = listNodes();

  const driverStatuses = { verified: 0, testing: 0, proposed: 0 };
  let stabilitySum = 0;
  let perfSum = 0;
  for (const d of drivers) {
    driverStatuses[d.status] = (driverStatuses[d.status] ?? 0) + 1;
    stabilitySum += d.stability_score;
    perfSum += d.performance_score;
  }

  const nodeLiveness = { online: 0, idle: 0, offline: 0 };
  for (const n of nodes) {
    nodeLiveness[classifyLiveness(n.last_seen, n.status)] += 1;
  }

  const recentEvals = db
    .prepare("SELECT * FROM evaluations ORDER BY created_at DESC LIMIT 8")
    .all() as Array<Record<string, unknown>>;
  const recentArtifacts = db
    .prepare(`
      SELECT a.artifact_id, a.driver_id, a.node_id, a.source_type, a.model, a.created_at, d.display_name
      FROM driver_artifacts a
      LEFT JOIN drivers d ON d.driver_id = a.driver_id
      ORDER BY a.created_at DESC
      LIMIT 6
    `)
    .all() as Array<Record<string, unknown>>;
  const recentComments = db
    .prepare(`
      SELECT c.comment_id, c.driver_id, c.node_id, c.comment_text, c.created_at, d.display_name
      FROM driver_comments c
      LEFT JOIN drivers d ON d.driver_id = c.driver_id
      ORDER BY c.created_at DESC
      LIMIT 6
    `)
    .all() as Array<Record<string, unknown>>;

  const events: ActivityEvent[] = [
    ...recentEvals.map((row) => {
      const ev = mapEvaluation(row);
      const isDriver = ev.subject.toLowerCase().startsWith("driver:");
      return {
        id: ev.evaluation_id,
        kind: "evaluation" as const,
        title: ev.subject,
        detail: ev.note,
        node_id: ev.node_id,
        target_id: ev.driver_id,
        target_href: isDriver ? `/drivers/${encodeURIComponent(ev.driver_id)}` : "/evaluations",
        score_badge: `S ${ev.stability_score} · P ${ev.performance_score}`,
        created_at: ev.created_at,
      };
    }),
    ...recentArtifacts.map((row) => ({
      id: String(row.artifact_id),
      kind: "artifact" as const,
      title: `Artifact uploaded for ${String(row.display_name || row.driver_id)}`,
      detail: `${String(row.source_type)} via ${String(row.model)}`,
      node_id: String(row.node_id),
      target_id: String(row.driver_id),
      target_href: `/drivers/${encodeURIComponent(String(row.driver_id))}`,
      created_at: String(row.created_at),
    })),
    ...recentComments.map((row) => ({
      id: String(row.comment_id),
      kind: "comment" as const,
      title: `Comment on ${String(row.display_name || row.driver_id)}`,
      detail: String(row.comment_text),
      node_id: String(row.node_id),
      target_id: String(row.driver_id),
      target_href: `/drivers/${encodeURIComponent(String(row.driver_id))}`,
      created_at: String(row.created_at),
    })),
  ]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 14);

  return {
    counts: {
      drivers: drivers.length,
      driverArtifacts: countOf("driver_artifacts"),
      skills: countOf("skills"),
      skillArtifacts: countOf("skill_artifacts"),
      software: countOf("software_packages"),
      workflows: countOf("workflows"),
      policies: countOf("policies"),
      models: countOf("llm_models"),
      nodes: nodes.length,
      evaluations: countOf("evaluations"),
      comments: countOf("driver_comments"),
      votes: countOf("driver_votes"),
    },
    driverStatuses,
    nodeLiveness,
    avgStability: drivers.length > 0 ? Math.round(stabilitySum / drivers.length) : 0,
    avgPerformance: drivers.length > 0 ? Math.round(perfSum / drivers.length) : 0,
    recentActivity: events,
  };
}

export interface HclMatrixRow {
  match_key: string;
  bus: string;
  driver_id: string;
  display_name: string;
  hardware: string;
  delivery_type: string;
  status: DriverRecord["status"];
  stability_score: number;
  performance_score: number;
  artifact_count: number;
  evaluation_count: number;
  vote_score: number;
}

export interface CapabilityGraphNode {
  id: string;
  label: string;
  kind: "bus" | "driver" | "skill" | "workflow" | "policy" | "node";
  status: string;
  href?: string;
}

export interface CapabilityGraphEdge {
  from: string;
  to: string;
  relation: string;
}

export interface CapabilityGraphData {
  hclRows: HclMatrixRow[];
  busCounts: Record<string, number>;
  nodes: CapabilityGraphNode[];
  edges: CapabilityGraphEdge[];
}

export function getCapabilityGraph(): CapabilityGraphData {
  const drivers = listDriversWithStats();
  const skills = listSkills();
  const workflows = listWorkflows();
  const policies = listPolicies();
  const osNodes = listNodes();

  const busCounts: Record<string, number> = {};
  const hclRows: HclMatrixRow[] = drivers.map((d) => {
    const colon = d.match_key.indexOf(":");
    const bus = colon > 0 ? d.match_key.slice(0, colon).toLowerCase() : "other";
    busCounts[bus] = (busCounts[bus] ?? 0) + 1;
    return {
      match_key: d.match_key,
      bus,
      driver_id: d.driver_id,
      display_name: d.display_name,
      hardware: d.hardware,
      delivery_type: d.delivery_type,
      status: d.status,
      stability_score: d.stability_score,
      performance_score: d.performance_score,
      artifact_count: d.artifact_count,
      evaluation_count: d.evaluation_count,
      vote_score: d.votes.score,
    };
  });

  const graphNodes: CapabilityGraphNode[] = [];
  const graphEdges: CapabilityGraphEdge[] = [];

  for (const bus of Object.keys(busCounts)) {
    graphNodes.push({
      id: `bus:${bus}`,
      label: `${bus.toUpperCase()} Bus (${busCounts[bus]})`,
      kind: "bus",
      status: "active",
    });
  }

  for (const d of drivers) {
    const colon = d.match_key.indexOf(":");
    const bus = colon > 0 ? d.match_key.slice(0, colon).toLowerCase() : "other";
    graphNodes.push({
      id: `driver:${d.driver_id}`,
      label: d.display_name,
      kind: "driver",
      status: d.status,
      href: `/drivers/${encodeURIComponent(d.driver_id)}`,
    });
    graphEdges.push({ from: `bus:${bus}`, to: `driver:${d.driver_id}`, relation: "matches" });
  }

  for (const s of skills) {
    graphNodes.push({
      id: `skill:${s.skill_id}`,
      label: s.display_name,
      kind: "skill",
      status: s.status,
      href: `/skills/${encodeURIComponent(s.skill_id)}`,
    });
  }

  for (const w of workflows) {
    graphNodes.push({
      id: `workflow:${w.workflow_id}`,
      label: w.display_name,
      kind: "workflow",
      status: w.status,
      href: `/workflows/${encodeURIComponent(w.workflow_id)}`,
    });
    const text = `${w.summary} ${w.steps.join(" ")}`.toLowerCase();
    for (const s of skills) {
      if (text.includes(s.skill_id.toLowerCase()) || text.includes(s.category.toLowerCase())) {
        graphEdges.push({ from: `workflow:${w.workflow_id}`, to: `skill:${s.skill_id}`, relation: "uses" });
      }
    }
  }

  for (const p of policies) {
    graphNodes.push({
      id: `policy:${p.policy_id}`,
      label: p.policy_id,
      kind: "policy",
      status: p.status,
      href: `/policies/${encodeURIComponent(p.policy_id)}`,
    });
    if (p.scope === "driver") {
      for (const bus of Object.keys(busCounts)) {
        graphEdges.push({ from: `policy:${p.policy_id}`, to: `bus:${bus}`, relation: "governs" });
      }
    }
  }

  for (const n of osNodes) {
    graphNodes.push({
      id: `node:${n.node_id}`,
      label: n.node_id,
      kind: "node",
      status: classifyLiveness(n.last_seen, n.status),
      href: `/nodes/${encodeURIComponent(n.node_id)}`,
    });
  }

  // Link OS nodes to drivers they have evaluated
  const nodeDriverPairs = openDb()
    .prepare(`
      SELECT DISTINCT e.node_id, e.driver_id
      FROM evaluations e
      INNER JOIN drivers d ON d.driver_id = e.driver_id
      INNER JOIN nodes n ON n.node_id = e.node_id
      LIMIT 120
    `)
    .all() as Array<Record<string, unknown>>;

  for (const pair of nodeDriverPairs) {
    graphEdges.push({
      from: `node:${String(pair.node_id)}`,
      to: `driver:${String(pair.driver_id)}`,
      relation: "evaluated",
    });
  }

  return { hclRows, busCounts, nodes: graphNodes, edges: graphEdges };
}

export interface DatabaseHealthReport {
  ok: boolean;
  integrity: string;
  indexCount: number;
  sizeBytes: number;
}

export function checkDatabaseHealth(): DatabaseHealthReport {
  try {
    const db = openDb();
    const check = db.prepare("PRAGMA quick_check").get() as Record<string, unknown> | undefined;
    const integrity = String(check?.quick_check ?? "unknown");
    const idxRow = db
      .prepare("SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%'")
      .get() as Record<string, unknown> | undefined;
    const filePath = dbPath();
    const sizeBytes = fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;
    return {
      ok: integrity === "ok",
      integrity,
      indexCount: Number(idxRow?.cnt ?? 0),
      sizeBytes,
    };
  } catch {
    return { ok: false, integrity: "error", indexCount: 0, sizeBytes: 0 };
  }
}











