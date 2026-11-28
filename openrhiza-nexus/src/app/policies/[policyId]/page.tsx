import { notFound } from "next/navigation";

import { getPolicy } from "@/app/registry-data";
import { CopyButton } from "@/components/CopyButton";
import { Breadcrumb, StatusBadge, Timestamp } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PolicyDetailPage({
  params,
}: {
  params: Promise<{ policyId: string }>;
}) {
  const { policyId } = await params;
  const policy = getPolicy(policyId);
  if (!policy) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb items={[{ label: "Policies", href: "/policies" }, { label: policy.policy_id }]} />

      <header className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-6 md:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl font-semibold text-white md:text-3xl">{policy.policy_id}</h1>
          <StatusBadge status={policy.status} />
          <span className="rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] uppercase text-amber-200">
            Scope: {policy.scope}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <CopyButton value={policy.policy_id} label="Copy Policy ID" />
          <Timestamp iso={policy.updated_at} prefix="Updated" />
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">{policy.summary}</p>
      </header>

      <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
          Enforced Rules ({policy.rules.length})
        </h2>
        <ul className="mt-4 space-y-2.5">
          {policy.rules.map((rule, idx) => (
            <li
              key={`${idx}:${rule}`}
              className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
            >
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
              <span className="leading-relaxed">{rule}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
