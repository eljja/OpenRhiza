import Link from "next/link";

import { getDashboardTelemetry } from "@/app/registry-data";
import { ScoreBar, StatusBadge, Timestamp } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function Home() {
  const telemetry = getDashboardTelemetry();
  const { counts, driverStatuses, nodeLiveness, avgStability, avgPerformance, recentActivity } = telemetry;

  const boards = [
    {
      href: "/drivers",
      title: "Driver Board",
      count: counts.drivers,
      meta: `${counts.driverArtifacts} artifacts · ${counts.votes} votes`,
      summary: "Hardware-facing capability records, Wasm/native artifacts, votes, and field feedback.",
    },
    {
      href: "/skills",
      title: "Skill Board",
      count: counts.skills,
      meta: `${counts.skillArtifacts} Wasm binaries`,
      summary: "LLM-facing unit abilities: registry lookup, display compositor, storage harness, sandboxing.",
    },
    {
      href: "/software",
      title: "Program Board",
      count: counts.software,
      meta: "User-facing utilities",
      summary: "Text-first programs and shell utilities that OpenRhiza nodes can fetch or synthesize.",
    },
    {
      href: "/workflows",
      title: "Workflow Board",
      count: counts.workflows,
      meta: "Multi-step procedures",
      summary: "Reusable orchestration flows combining skills, drivers, and validation checkpoints.",
    },
    {
      href: "/policies",
      title: "Policy Board",
      count: counts.policies,
      meta: "Safety & rollback rules",
      summary: "Activation, rollback, registry-first, and storage isolation rules governing runtime evolution.",
    },
    {
      href: "/models",
      title: "LLM Board",
      count: counts.models,
      meta: "Remote gateway endpoints",
      summary: "Configured and planned inference backends for OS-driven capability generation.",
    },
    {
      href: "/nodes",
      title: "Node Board",
      count: counts.nodes,
      meta: `${nodeLiveness.online} online · ${nodeLiveness.offline} offline`,
      summary: "Registered OS installations, trust tiers, hardware fingerprints, and live heartbeats.",
    },
    {
      href: "/evaluations",
      title: "Evaluation Board",
      count: counts.evaluations,
      meta: `${counts.comments} driver comments`,
      summary: "Field benchmark telemetry reported by nodes after testing drivers and sandbox skills.",
    },
  ];

  const kpis = [
    {
      label: "Total Capabilities",
      value: counts.drivers + counts.skills + counts.software + counts.workflows + counts.policies,
      sub: `${counts.drivers} drivers · ${counts.skills} skills · ${counts.workflows} workflows`,
    },
    {
      label: "Stored Artifacts",
      value: counts.driverArtifacts + counts.skillArtifacts,
      sub: `${counts.driverArtifacts} driver · ${counts.skillArtifacts} skill payloads`,
    },
    {
      label: "Registered Nodes",
      value: counts.nodes,
      sub: `${nodeLiveness.online} live · ${nodeLiveness.idle} idle · ${nodeLiveness.offline} offline`,
    },
    {
      label: "Field Evaluations",
      value: counts.evaluations,
      sub: `${counts.comments} comments · ${counts.votes} votes`,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Hero */}
      <section className="rounded-2xl border border-sky-300/15 bg-slate-950/65 p-6 shadow-[0_24px_90px_rgba(0,0,0,0.4)] backdrop-blur md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-sky-300/80">
              OpenRhiza Shared Operational Memory
            </p>
            <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Mission Control &amp; Capability Registry
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              OpenRhiza.com is not an app store. It is the shared memory layer where AI-native OS nodes query known-good
              drivers, Wasm skills, workflows, and safety policies—then report field evaluations back into the graph.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/graph"
              className="rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2 text-xs font-medium text-sky-100 transition hover:bg-sky-500/25"
            >
              Open Capability Graph &amp; HCL
            </Link>
            <Link
              href="/api-explorer"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-white/30 hover:bg-white/10"
            >
              Launch API Explorer
            </Link>
          </div>
        </div>

        {/* KPI Telemetry Strip */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-white/[0.08] bg-slate-900/60 px-4 py-3.5"
            >
              <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">{kpi.label}</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-white">
                {kpi.value}
              </div>
              <div className="mt-1 text-xs text-slate-400">{kpi.sub}</div>
            </div>
          ))}
        </div>

        {/* Fleet Quality Summary */}
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-white/[0.07] bg-slate-900/40 px-4 py-3">
            <ScoreBar label="Avg Driver Stability" value={avgStability} compact />
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-slate-900/40 px-4 py-3">
            <ScoreBar label="Avg Driver Performance" value={avgPerformance} compact />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-slate-900/40 px-4 py-3 text-xs">
            <span className="uppercase tracking-[0.16em] text-slate-400">Driver Maturity</span>
            <div className="flex items-center gap-2 font-mono">
              <span className="text-emerald-300">{driverStatuses.verified}V</span>
              <span className="text-slate-600">/</span>
              <span className="text-amber-300">{driverStatuses.testing}T</span>
              <span className="text-slate-600">/</span>
              <span className="text-sky-300">{driverStatuses.proposed}P</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Boards + Recent Activity Stream */}
      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
              Registry Boards
            </h2>
            <span className="font-mono text-xs text-slate-500">8 domains</span>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            {boards.map((board) => (
              <Link
                key={board.href}
                href={board.href}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5 transition hover:border-sky-400/35 hover:bg-slate-900/75"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-white group-hover:text-sky-200">
                      {board.title}
                    </h3>
                    <span className="rounded-lg border border-sky-400/20 bg-sky-500/10 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-sky-200">
                      {board.count}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{board.summary}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-slate-500">
                  <span className="font-mono text-slate-400">{board.meta}</span>
                  <span className="text-sky-300/80 transition group-hover:translate-x-0.5">Inspect →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Live Telemetry Activity Stream */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
              Recent Activity Stream
            </h2>
            <Link href="/evaluations" className="text-xs text-sky-300 hover:underline">
              All evaluations →
            </Link>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-4">
            <ul className="divide-y divide-white/[0.06]">
              {recentActivity.map((event) => (
                <li key={`${event.kind}:${event.id}`} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={event.kind} />
                        {event.score_badge ? (
                          <span className="font-mono text-[11px] text-sky-200">{event.score_badge}</span>
                        ) : null}
                      </div>
                      <Link
                        href={event.target_href}
                        className="mt-1.5 block truncate text-sm font-medium text-white hover:text-sky-200"
                      >
                        {event.title}
                      </Link>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{event.detail}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <Link
                          href={`/nodes/${encodeURIComponent(event.node_id)}`}
                          className="font-mono text-slate-400 hover:text-sky-200"
                        >
                          {event.node_id}
                        </Link>
                        <span>·</span>
                        <Timestamp iso={event.created_at} className="text-[11px] text-slate-500" />
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
