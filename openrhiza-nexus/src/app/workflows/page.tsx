import Link from "next/link";

import { listWorkflows } from "@/app/registry-data";
import { Breadcrumb, PageHeader, StatusBadge, Timestamp } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function WorkflowsPage() {
  const workflows = listWorkflows();

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "Workflows" }]} />
      <PageHeader
        eyebrow="Capability Board"
        title="Workflow Board"
        description="Reusable multi-step procedures for driver acquisition, display bring-up, program setup, and sandbox skill orchestration."
        badge={<span className="font-mono text-xs text-slate-400">{workflows.length} workflows</span>}
      />

      <div className="grid gap-3.5 md:grid-cols-2">
        {workflows.map((workflow) => (
          <article
            key={workflow.workflow_id}
            className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5 transition hover:border-sky-400/30 hover:bg-slate-900/65"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/workflows/${encodeURIComponent(workflow.workflow_id)}`}
                    className="text-lg font-semibold text-white hover:text-sky-200"
                  >
                    {workflow.display_name}
                  </Link>
                  <div className="mt-1 font-mono text-xs text-sky-300">{workflow.workflow_id}</div>
                </div>
                <StatusBadge status={workflow.status} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">{workflow.summary}</p>
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs text-slate-400">
                {workflow.steps.slice(0, 3).map((step) => (
                  <li key={step}>{step}</li>
                ))}
                {workflow.steps.length > 3 ? (
                  <li className="list-none pl-0 text-sky-300">+{workflow.steps.length - 3} more steps</li>
                ) : null}
              </ol>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
              <Timestamp iso={workflow.updated_at} prefix="Updated" className="text-[11px] text-slate-500" />
              <Link
                href={`/workflows/${encodeURIComponent(workflow.workflow_id)}`}
                className="font-medium text-sky-300 hover:underline"
              >
                View pipeline →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
