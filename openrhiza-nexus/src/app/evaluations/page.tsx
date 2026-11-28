import Link from "next/link";

import { listEvaluationsPaginated } from "@/app/registry-data";
import { Breadcrumb, PageHeader, ScoreBar, Timestamp } from "@/components/ui";

export const dynamic = "force-dynamic";

const SUBJECT_TYPES = ["all", "driver", "skill", "workflow", "program"] as const;

export default async function EvaluationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; type?: string; q?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const subjectType = SUBJECT_TYPES.includes((params.type ?? "all") as (typeof SUBJECT_TYPES)[number])
    ? (params.type ?? "all")
    : "all";
  const search = (params.q ?? "").trim();

  const result = listEvaluationsPaginated({
    page,
    pageSize: 25,
    subjectType,
    search,
  });

  function buildUrl(overrides: { page?: number; type?: string; q?: string }) {
    const next = new URLSearchParams();
    const t = overrides.type ?? subjectType;
    const q = overrides.q ?? search;
    const p = overrides.page ?? 1;
    if (t && t !== "all") next.set("type", t);
    if (q) next.set("q", q);
    if (p > 1) next.set("page", String(p));
    const qs = next.toString();
    return qs ? `/evaluations?${qs}` : "/evaluations";
  }

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "Evaluations" }]} />
      <PageHeader
        eyebrow="Field Telemetry"
        title="Evaluation Board"
        description="Observed stability and performance benchmarks reported by OpenRhiza nodes after testing drivers, skills, workflows, and programs."
        badge={
          <span className="font-mono text-xs text-slate-400">
            {result.total} records · Page {result.page}/{result.totalPages}
          </span>
        }
      />

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-slate-950/60 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {SUBJECT_TYPES.map((t) => (
            <Link
              key={t}
              href={buildUrl({ type: t, page: 1 })}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs uppercase transition ${
                subjectType === t
                  ? "border-sky-400/40 bg-sky-500/20 text-sky-100"
                  : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
              }`}
            >
              {t}
            </Link>
          ))}
        </div>

        <form action="/evaluations" method="get" className="flex items-center gap-2">
          {subjectType !== "all" ? <input type="hidden" name="type" value={subjectType} /> : null}
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Search subject, driver, node, note..."
            className="w-60 rounded-xl border border-white/10 bg-slate-900/75 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-100 hover:bg-sky-500/25"
          >
            Search
          </button>
        </form>
      </div>

      {/* Paginated Feed */}
      {result.items.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-10 text-center text-sm text-slate-400">
          No evaluation records match this filter.
        </div>
      ) : (
        <div className="grid gap-3">
          {result.items.map((evaluation) => {
            const lowerSub = evaluation.subject.toLowerCase();
            const isDriver = lowerSub.startsWith("driver:");
            const isSkill = lowerSub.startsWith("skill:");
            const targetHref = isDriver
              ? `/drivers/${encodeURIComponent(evaluation.driver_id)}`
              : isSkill
                ? `/skills/${encodeURIComponent(evaluation.driver_id)}`
                : null;

            return (
              <article
                key={evaluation.evaluation_id}
                className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    {targetHref ? (
                      <Link href={targetHref} className="text-base font-semibold text-white hover:text-sky-200">
                        {evaluation.subject}
                      </Link>
                    ) : (
                      <h2 className="text-base font-semibold text-white">{evaluation.subject}</h2>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
                      <span className="text-sky-300">{evaluation.driver_id}</span>
                      {evaluation.hardware_match_key ? (
                        <>
                          <span className="text-slate-600">·</span>
                          <span>{evaluation.hardware_match_key}</span>
                        </>
                      ) : null}
                      <span className="text-slate-600">·</span>
                      <Link
                        href={`/nodes/${encodeURIComponent(evaluation.node_id)}`}
                        className="text-slate-300 hover:text-sky-200 hover:underline"
                      >
                        {evaluation.node_id}
                      </Link>
                      <span className="text-slate-600">·</span>
                      <Timestamp iso={evaluation.created_at} className="text-xs text-slate-500" />
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{evaluation.note}</p>
                  </div>

                  <div className="grid w-full shrink-0 grid-cols-2 gap-2.5 lg:w-64">
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2">
                      <ScoreBar label="Stability" value={evaluation.stability_score} compact />
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2">
                      <ScoreBar label="Perf" value={evaluation.performance_score} compact />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      <nav className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-slate-950/60 px-4 py-3 text-xs">
        <span className="font-mono text-slate-400">
          Showing {(result.page - 1) * result.pageSize + (result.items.length ? 1 : 0)}–
          {(result.page - 1) * result.pageSize + result.items.length} of {result.total}
        </span>
        <div className="flex items-center gap-2">
          {result.page > 1 ? (
            <Link
              href={buildUrl({ page: result.page - 1 })}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-slate-200 hover:bg-white/10"
            >
              ← Prev
            </Link>
          ) : (
            <span className="rounded-lg border border-white/5 px-3 py-1.5 text-slate-600">← Prev</span>
          )}
          <span className="font-mono text-slate-300">
            {result.page} / {result.totalPages}
          </span>
          {result.page < result.totalPages ? (
            <Link
              href={buildUrl({ page: result.page + 1 })}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-slate-200 hover:bg-white/10"
            >
              Next →
            </Link>
          ) : (
            <span className="rounded-lg border border-white/5 px-3 py-1.5 text-slate-600">Next →</span>
          )}
        </div>
      </nav>
    </div>
  );
}
