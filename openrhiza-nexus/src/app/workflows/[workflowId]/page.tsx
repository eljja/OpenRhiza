import { notFound } from "next/navigation";

import { getWorkflow } from "@/app/registry-data";
import { CopyButton } from "@/components/CopyButton";
import { Breadcrumb, StatusBadge, Timestamp } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function WorkflowDetailPage({
  params,
}: {
  params: Promise<{ workflowId: string }>;
}) {
  const { workflowId } = await params;
  const workflow = getWorkflow(workflowId);
  if (!workflow) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb items={[{ label: "Workflows", href: "/workflows" }, { label: workflow.workflow_id }]} />

      <header className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-6 md:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-white md:text-3xl">{workflow.display_name}</h1>
          <StatusBadge status={workflow.status} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <code className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-200">
            {workflow.workflow_id}
          </code>
          <CopyButton value={workflow.workflow_id} label="Copy ID" />
          <Timestamp iso={workflow.updated_at} prefix="Updated" />
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">{workflow.summary}</p>
      </header>

      <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
          Execution Steps ({workflow.steps.length})
        </h2>
        <ol className="mt-4 space-y-3">
          {workflow.steps.map((step, index) => (
            <li
              key={`${index}:${step}`}
              className="flex items-start gap-3.5 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-sky-400/35 bg-sky-500/15 font-mono text-xs font-semibold text-sky-200">
                {index + 1}
              </span>
              <span className="text-sm leading-relaxed text-slate-200">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
