import Link from "next/link";

import { listEvaluationsPaginated, listNodes } from "@/app/registry-data";
import { Breadcrumb, PageHeader, StatusBadge, Timestamp } from "@/components/ui";
import { computeNodeLiveness } from "@/lib/node-liveness";

export const dynamic = "force-dynamic";

export default function NodesPage() {
  const nodes = listNodes();
  const latestEvals = listEvaluationsPaginated({ page: 1, pageSize: 10 });

  const livenessCounts = { online: 0, idle: 0, offline: 0 };
  const enrichedNodes = nodes.map((node) => {
    const liveStatus = computeNodeLiveness(node.last_seen, node.status);
    livenessCounts[liveStatus] += 1;
    return { ...node, liveStatus };
  });

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "OS Nodes" }]} />
      <PageHeader
        eyebrow="Field Telemetry"
        title="Node Board"
        description="Registered OpenRhiza installations with dynamic heartbeat liveness (online ≤ 15m, idle ≤ 24h, offline > 24h), trust tiers, and latest field evaluations."
        badge={
          <span className="font-mono text-xs text-slate-400">
            {livenessCounts.online} online · {livenessCounts.idle} idle · {livenessCounts.offline} offline
          </span>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            Registered Nodes ({enrichedNodes.length})
          </h2>
          {enrichedNodes.map((node) => (
            <article
              key={node.node_id}
              className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5 transition hover:border-sky-400/30 hover:bg-slate-900/65"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/nodes/${encodeURIComponent(node.node_id)}`}
                  className="truncate font-mono text-sm font-semibold text-white hover:text-sky-200"
                >
                  {node.node_id}
                </Link>
                <div className="flex items-center gap-2">
                  <StatusBadge status={node.liveStatus} />
                  <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-300">
                    {node.trust_tier}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                <span>OS: <span className="font-mono text-slate-200">{node.os_version || "unknown"}</span></span>
                <span>TPM: <span className="font-mono text-slate-200">{node.tpm_present ? "present" : "software"}</span></span>
                <Timestamp iso={node.last_seen} prefix="Last seen" />
              </div>

              {node.hardware_fingerprint ? (
                <div className="mt-2 truncate font-mono text-[11px] text-sky-300/85">
                  FP: {node.hardware_fingerprint}
                </div>
              ) : null}

              {node.note ? <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{node.note}</p> : null}

              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
                <span className="font-mono text-[11px] text-slate-500">
                  {node.transport_capabilities.length} capabilities
                </span>
                <Link
                  href={`/nodes/${encodeURIComponent(node.node_id)}`}
                  className="font-medium text-sky-300 hover:underline"
                >
                  Inspect hardware &amp; history →
                </Link>
              </div>
            </article>
          ))}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Latest 10 Evaluations (of {latestEvals.total})
            </h2>
            <Link href="/evaluations" className="text-xs text-sky-300 hover:underline">
              View all →
            </Link>
          </div>
          <div className="space-y-2.5">
            {latestEvals.items.map((evaluation) => {
              const isDriver = evaluation.subject.toLowerCase().startsWith("driver:");
              return (
                <article
                  key={evaluation.evaluation_id}
                  className="rounded-xl border border-white/[0.08] bg-slate-950/55 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {isDriver ? (
                        <Link
                          href={`/drivers/${encodeURIComponent(evaluation.driver_id)}`}
                          className="block truncate text-sm font-medium text-white hover:text-sky-200"
                        >
                          {evaluation.subject}
                        </Link>
                      ) : (
                        <div className="truncate text-sm font-medium text-white">{evaluation.subject}</div>
                      )}
                      <Link
                        href={`/nodes/${encodeURIComponent(evaluation.node_id)}`}
                        className="mt-0.5 block truncate font-mono text-[11px] text-sky-300/80 hover:underline"
                      >
                        {evaluation.node_id}
                      </Link>
                    </div>
                    <div className="shrink-0 font-mono text-xs tabular-nums text-slate-300">
                      S:{evaluation.stability_score} · P:{evaluation.performance_score}
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-400">{evaluation.note}</p>
                  <Timestamp iso={evaluation.created_at} className="mt-2 block text-[11px] text-slate-500" />
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
