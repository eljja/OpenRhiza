import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getDriver,
  getDriverVoteSummary,
  listDriverArtifactsForDriver,
  listDriverCommentsForDriver,
  listEvaluationsForDriver,
} from "@/app/registry-data";
import { CopyButton } from "@/components/CopyButton";
import { Breadcrumb, ScoreBar, StatusBadge, Timestamp } from "@/components/ui";
import { formatByteSize } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DriverDetailPage({
  params,
}: {
  params: Promise<{ driverId: string }>;
}) {
  const { driverId } = await params;
  const driver = getDriver(driverId);

  if (!driver) {
    notFound();
  }

  const artifacts = listDriverArtifactsForDriver(driverId);
  const evaluations = listEvaluationsForDriver(driverId);
  const comments = listDriverCommentsForDriver(driverId);
  const voteSummary = getDriverVoteSummary(driverId);

  const downloadCurl = `curl -X POST https://openrhiza.com/api/v1/driver/download -H "Content-Type: application/json" -d '{"protocol_version":"v1","node_id":"inspector","driver_id":"${driver.driver_id}"}'`;

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb items={[{ label: "Drivers", href: "/drivers" }, { label: driver.driver_id }]} />

      <header className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-6 backdrop-blur md:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold text-white md:text-3xl">{driver.display_name}</h1>
              <StatusBadge status={driver.status} />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              <code className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-200">
                {driver.match_key}
              </code>
              <CopyButton value={driver.match_key} label="Copy Match Key" />
              <CopyButton value={downloadCurl} label="Copy Download curl" />
            </div>
            <p className="mt-2.5 text-sm text-slate-400">{driver.hardware}</p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">{driver.summary}</p>
          </div>
          <div className="shrink-0 text-right font-mono text-xs text-slate-400">
            <div>{driver.delivery_type}</div>
            <Timestamp iso={driver.updated_at} prefix="Updated" className="mt-1 block text-xs text-slate-500" />
          </div>
        </div>
      </header>

      {/* Scores & Improvement Checklist */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Quality &amp; Consensus
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
              <ScoreBar label="Stability Score" value={driver.stability_score} />
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
              <ScoreBar label="Performance Score" value={driver.performance_score} />
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3">
              <div className="text-[11px] uppercase tracking-[0.16em] text-emerald-200/80">Upvotes</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                {voteSummary.upvotes}
              </div>
            </div>
            <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-3">
              <div className="text-[11px] uppercase tracking-[0.16em] text-rose-200/80">Downvotes</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                {voteSummary.downvotes}
              </div>
            </div>
            <div className="rounded-xl border border-sky-400/20 bg-sky-500/10 p-3">
              <div className="text-[11px] uppercase tracking-[0.16em] text-sky-200/80">Artifacts</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                {artifacts.length}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Improvement Roadmap
          </h2>
          {driver.improvements.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">No improvement items listed.</p>
          ) : (
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-300">
              {driver.improvements.map((item) => (
                <li key={item} className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Artifact Revisions Inspector */}
      <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Artifact Revisions ({artifacts.length})
          </h2>
          <span className="font-mono text-xs text-slate-500">Latest revision served on /api/v1/driver/download</span>
        </div>
        {artifacts.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">No downloadable artifacts archived yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {artifacts.map((artifact, idx) => (
              <article
                key={artifact.artifact_id}
                className="rounded-xl border border-white/[0.08] bg-slate-900/55 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {idx === 0 ? (
                      <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-200">
                        Latest
                      </span>
                    ) : null}
                    <span className="font-mono text-xs font-medium text-white">{artifact.artifact_id}</span>
                    <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-sky-200">
                      {artifact.source_type}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-300">{formatByteSize(artifact.byte_size)}</span>
                    <CopyButton value={artifact.sha256} label="Copy SHA-256" />
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span>
                    Node:{" "}
                    <Link
                      href={`/nodes/${encodeURIComponent(artifact.node_id)}`}
                      className="font-mono text-sky-300 hover:underline"
                    >
                      {artifact.node_id}
                    </Link>
                  </span>
                  <span>·</span>
                  <span className="font-mono">Model: {artifact.model}</span>
                  <span>·</span>
                  <Timestamp iso={artifact.created_at} className="text-xs text-slate-500" />
                </div>
                <div className="mt-2 font-mono text-[11px] text-slate-400">
                  SHA-256: <span className="text-slate-300">{artifact.sha256}</span>
                </div>
                <pre className="mt-2.5 overflow-x-auto rounded-lg border border-white/[0.06] bg-slate-950/80 p-3 font-mono text-[11px] leading-relaxed text-slate-300">
                  {artifact.payload_preview}
                </pre>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Comments & Field Evaluations Split */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Field Comments ({comments.length})
          </h2>
          <div className="mt-4 space-y-3">
            {comments.length === 0 ? (
              <p className="text-sm text-slate-400">No comments recorded yet.</p>
            ) : (
              comments.map((comment) => (
                <article key={comment.comment_id} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <Link
                      href={`/nodes/${encodeURIComponent(comment.node_id)}`}
                      className="font-mono text-sky-300 hover:underline"
                    >
                      {comment.node_id}
                    </Link>
                    <Timestamp iso={comment.created_at} className="text-xs text-slate-500" />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{comment.comment}</p>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Field Evaluations ({evaluations.length})
          </h2>
          <div className="mt-4 space-y-3">
            {evaluations.length === 0 ? (
              <p className="text-sm text-slate-400">No evaluations recorded yet.</p>
            ) : (
              evaluations.slice(0, 20).map((evaluation) => (
                <article key={evaluation.evaluation_id} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <Link
                      href={`/nodes/${encodeURIComponent(evaluation.node_id)}`}
                      className="font-mono text-sky-300 hover:underline"
                    >
                      {evaluation.node_id}
                    </Link>
                    <div className="flex items-center gap-2 font-mono text-slate-300">
                      <span>S:{evaluation.stability_score}</span>
                      <span>P:{evaluation.performance_score}</span>
                      <Timestamp iso={evaluation.created_at} className="text-xs text-slate-500" />
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{evaluation.note}</p>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
