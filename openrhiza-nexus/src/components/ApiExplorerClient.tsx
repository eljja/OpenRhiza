"use client";

import { useMemo, useState } from "react";

import { CopyButton } from "@/components/CopyButton";

interface EndpointSpec {
  id: string;
  method: "GET" | "POST";
  path: string;
  category: "System" | "Discovery" | "Download" | "Write (Node/Auth)";
  description: string;
  executable: boolean;
  sampleBody?: Record<string, unknown>;
}

const ENDPOINTS: EndpointSpec[] = [
  {
    id: "health",
    method: "GET",
    path: "/api/health",
    category: "System",
    description: "Check runtime uptime and SQLite database integrity.",
    executable: true,
  },
  {
    id: "search",
    method: "GET",
    path: "/api/v1/search?q=e1000",
    category: "Discovery",
    description: "Unified search across drivers, skills, software, workflows, policies, and nodes.",
    executable: true,
  },
  {
    id: "graph",
    method: "GET",
    path: "/api/v1/graph",
    category: "Discovery",
    description: "Retrieve Hardware Compatibility Matrix and capability topology graph JSON.",
    executable: true,
  },
  {
    id: "driver-query",
    method: "POST",
    path: "/api/v1/driver/query",
    category: "Discovery",
    description: "Query matching drivers for a node's scanned PCI/USB devices.",
    executable: true,
    sampleBody: {
      protocol_version: "v1",
      node_id: "explorer-preview",
      hardware_fingerprint: "sha256:demo",
      devices: [{ bus_type: "pci", vendor_id: "8086", device_id: "100e" }],
    },
  },
  {
    id: "skill-query",
    method: "POST",
    path: "/api/v1/skill/query",
    category: "Discovery",
    description: "Discover LLM/sandbox skills matching domains or capabilities.",
    executable: true,
    sampleBody: {
      protocol_version: "v1",
      node_id: "explorer-preview",
      preferred_domains: ["display", "registry"],
      capabilities: ["sandbox_skill"],
    },
  },
  {
    id: "skill-download",
    method: "POST",
    path: "/api/v1/skill/download",
    category: "Download",
    description: "Fetch the latest downloadable Wasm hex payload for a skill.",
    executable: true,
    sampleBody: {
      protocol_version: "v1",
      node_id: "explorer-preview",
      skill_id: "skill_registry_lookup_v1",
    },
  },
  {
    id: "workflow-query",
    method: "POST",
    path: "/api/v1/workflow/query",
    category: "Discovery",
    description: "Find reusable multi-step orchestration workflows for a goal.",
    executable: true,
    sampleBody: {
      protocol_version: "v1",
      node_id: "explorer-preview",
      goal: "driver",
      available_skills: ["skill_registry_lookup_v1"],
    },
  },
  {
    id: "policy-query",
    method: "POST",
    path: "/api/v1/policy/query",
    category: "Discovery",
    description: "Retrieve runtime, driver, storage, or workflow governance policies.",
    executable: true,
    sampleBody: {
      protocol_version: "v1",
      node_id: "explorer-preview",
      scope: "all",
    },
  },
  {
    id: "evaluation-query",
    method: "POST",
    path: "/api/v1/evaluation/query",
    category: "Discovery",
    description: "Query field evaluation records filtered by subject type.",
    executable: true,
    sampleBody: {
      protocol_version: "v1",
      node_id: "explorer-preview",
      subject_type: "driver",
    },
  },
  {
    id: "driver-upload",
    method: "POST",
    path: "/api/v1/driver/upload",
    category: "Write (Node/Auth)",
    description: "Upload a generated or compiled driver candidate (rate-limited, optional Bearer/Ed25519 auth).",
    executable: false,
    sampleBody: {
      protocol_version: "v1",
      node_id: "my-node-01",
      match_key: "pci:8086:100e",
      display_name: "Intel e1000 Candidate",
      hardware: "Intel 82540EM",
      source_type: "seed_local_wasm",
      model: "builder-v1",
      prompt_hash: "sha256:...",
      payload_text: "base64:...",
    },
  },
];

export function ApiExplorerClient() {
  const [selectedId, setSelectedId] = useState(ENDPOINTS[0].id);
  const selected = useMemo(
    () => ENDPOINTS.find((e) => e.id === selectedId) ?? ENDPOINTS[0],
    [selectedId],
  );
  const [bodyText, setBodyText] = useState(
    selected.sampleBody ? JSON.stringify(selected.sampleBody, null, 2) : "",
  );
  const [running, setRunning] = useState(false);
  const [statusLine, setStatusLine] = useState<string>("");
  const [responseText, setResponseText] = useState<string>("");

  function handleSelect(spec: EndpointSpec) {
    setSelectedId(spec.id);
    setBodyText(spec.sampleBody ? JSON.stringify(spec.sampleBody, null, 2) : "");
    setStatusLine("");
    setResponseText("");
  }

  const curlSnippet = useMemo(() => {
    const base = "https://openrhiza.com";
    if (selected.method === "GET") {
      return `curl -s "${base}${selected.path}"`;
    }
    const compact = bodyText.replace(/\s+/g, " ").trim();
    return `curl -s -X POST "${base}${selected.path}" -H "Content-Type: application/json" -d '${compact}'`;
  }, [selected, bodyText]);

  async function runRequest() {
    if (!selected.executable) return;
    setRunning(true);
    setStatusLine("");
    const started = performance.now();
    try {
      const res = await fetch(selected.path, {
        method: selected.method,
        headers: selected.method === "POST" ? { "Content-Type": "application/json" } : undefined,
        body: selected.method === "POST" ? bodyText : undefined,
      });
      const elapsed = Math.round(performance.now() - started);
      setStatusLine(`HTTP ${res.status} · ${elapsed} ms`);
      const text = await res.text();
      try {
        const parsed = JSON.parse(text);
        const pretty = JSON.stringify(parsed, null, 2);
        setResponseText(pretty.length > 16000 ? `${pretty.slice(0, 16000)}\n... (truncated for preview)` : pretty);
      } catch {
        setResponseText(text.slice(0, 8000));
      }
    } catch (err) {
      setStatusLine("Network Error");
      setResponseText(String(err));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      {/* Endpoint List */}
      <aside className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-3">
        <ul className="space-y-1">
          {ENDPOINTS.map((ep) => {
            const active = ep.id === selected.id;
            return (
              <li key={ep.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(ep)}
                  className={`w-full rounded-xl px-3 py-2.5 text-left transition ${
                    active
                      ? "border border-sky-400/30 bg-sky-500/15 text-white"
                      : "border border-transparent text-slate-300 hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        ep.method === "GET"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-sky-500/15 text-sky-300"
                      }`}
                    >
                      {ep.method}
                    </span>
                    <span className="truncate font-mono text-xs">{ep.path}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">{ep.category}</div>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Request / Response Workbench */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-slate-950/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-xs font-semibold text-sky-200">
                {selected.method}
              </span>
              <code className="font-mono text-sm text-white">{selected.path}</code>
            </div>
            <p className="mt-2 text-xs text-slate-400">{selected.description}</p>
          </div>
          <div className="flex items-center gap-2">
            <CopyButton value={curlSnippet} label="Copy curl" />
            {selected.executable ? (
              <button
                type="button"
                disabled={running}
                onClick={runRequest}
                className="rounded-lg border border-emerald-400/35 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/30 disabled:opacity-50"
              >
                {running ? "Running..." : "Send Live Request"}
              </button>
            ) : (
              <span className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-200">
                Write Endpoint (CLI / Node only)
              </span>
            )}
          </div>
        </div>

        {selected.method === "POST" ? (
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              JSON Request Body
            </label>
            <textarea
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              rows={8}
              spellCheck={false}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900/80 p-3 font-mono text-xs text-sky-100 focus:border-sky-400/50 focus:outline-none"
            />
          </div>
        ) : null}

        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Live Response
            </span>
            {statusLine ? <span className="font-mono text-xs text-emerald-300">{statusLine}</span> : null}
          </div>
          <pre className="mt-2 max-h-[420px] min-h-[160px] overflow-auto rounded-xl border border-white/[0.08] bg-[#02060f] p-4 font-mono text-xs leading-relaxed text-slate-200">
            {responseText || "Click 'Send Live Request' to inspect the live JSON response from this server."}
          </pre>
        </div>
      </div>
    </div>
  );
}
