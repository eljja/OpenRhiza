"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { CapabilityGraphData, CapabilityGraphNode } from "@/app/registry-data";
import { StatusBadge } from "@/components/ui";

export function CapabilityGraphView({ graph }: { graph: CapabilityGraphData }) {
  const [selectedBus, setSelectedBus] = useState<string>("all");
  const [selectedKind, setSelectedKind] = useState<string>("all");

  const buses = useMemo(
    () => ["all", ...Object.keys(graph.busCounts).sort()],
    [graph.busCounts],
  );

  const filteredHcl = useMemo(() => {
    return graph.hclRows.filter((row) => selectedBus === "all" || row.bus === selectedBus);
  }, [graph.hclRows, selectedBus]);

  const groupedNodes = useMemo(() => {
    const groups: Record<string, CapabilityGraphNode[]> = {
      bus: [],
      driver: [],
      skill: [],
      workflow: [],
      policy: [],
      node: [],
    };
    for (const n of graph.nodes) {
      if (selectedKind !== "all" && n.kind !== selectedKind) continue;
      groups[n.kind]?.push(n);
    }
    return groups;
  }, [graph.nodes, selectedKind]);

  const edgeCountByNode = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of graph.edges) {
      map[e.from] = (map[e.from] ?? 0) + 1;
      map[e.to] = (map[e.to] ?? 0) + 1;
    }
    return map;
  }, [graph.edges]);

  return (
    <div className="space-y-6">
      {/* Hardware Compatibility Matrix (HCL) */}
      <section className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Hardware Compatibility Matrix (HCL)</h2>
            <p className="mt-1 text-xs text-slate-400">
              Verified and testing driver bindings mapped by bus &amp; hardware match key.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {buses.map((bus) => (
              <button
                key={bus}
                type="button"
                onClick={() => setSelectedBus(bus)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs uppercase transition ${
                  selectedBus === bus
                    ? "border-sky-400/40 bg-sky-500/20 text-sky-100"
                    : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                }`}
              >
                {bus === "all" ? `All (${graph.hclRows.length})` : `${bus} (${graph.busCounts[bus]})`}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-[0.16em] text-slate-400">
                <th className="py-2.5 pr-4">Match Key</th>
                <th className="py-2.5 pr-4">Driver</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Stability</th>
                <th className="py-2.5 pr-4">Perf</th>
                <th className="py-2.5 pr-4">Artifacts</th>
                <th className="py-2.5 pr-4">Evals</th>
                <th className="py-2.5">Votes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredHcl.map((row) => (
                <tr key={row.driver_id} className="hover:bg-white/[0.03]">
                  <td className="py-3 pr-4 font-mono text-sky-300">{row.match_key}</td>
                  <td className="py-3 pr-4">
                    <Link
                      href={`/drivers/${encodeURIComponent(row.driver_id)}`}
                      className="font-medium text-white hover:text-sky-200"
                    >
                      {row.display_name}
                    </Link>
                    <div className="mt-0.5 max-w-xs truncate text-[11px] text-slate-400">{row.hardware}</div>
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-white">{row.stability_score}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-white">{row.performance_score}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">{row.artifact_count}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">{row.evaluation_count}</td>
                  <td className="py-3 font-mono tabular-nums text-emerald-300">
                    {row.vote_score >= 0 ? `+${row.vote_score}` : row.vote_score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Capability Topology Explorer */}
      <section className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Capability Graph Topology</h2>
            <p className="mt-1 text-xs text-slate-400">
              {graph.nodes.length} entities connected by {graph.edges.length} relationships (matches, uses, governs, evaluated).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["all", "bus", "driver", "skill", "workflow", "policy", "node"].map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setSelectedKind(kind)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs uppercase transition ${
                  selectedKind === kind
                    ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-100"
                    : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                }`}
              >
                {kind}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Object.entries(groupedNodes)
            .filter(([, list]) => list.length > 0)
            .map(([kind, list]) => (
              <div key={kind} className="rounded-xl border border-white/[0.07] bg-slate-900/50 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">
                    {kind}s
                  </h3>
                  <span className="font-mono text-[11px] text-slate-500">{list.length}</span>
                </div>
                <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {list.map((node) => (
                    <li
                      key={node.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.05] bg-slate-950/60 px-2.5 py-2 text-xs"
                    >
                      {node.href ? (
                        <Link href={node.href} className="truncate font-medium text-slate-200 hover:text-sky-200">
                          {node.label}
                        </Link>
                      ) : (
                        <span className="truncate font-medium text-slate-200">{node.label}</span>
                      )}
                      <span className="shrink-0 font-mono text-[10px] text-slate-500">
                        {edgeCountByNode[node.id] ?? 0} links
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
