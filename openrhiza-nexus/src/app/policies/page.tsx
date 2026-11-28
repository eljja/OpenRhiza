import Link from "next/link";

import { listPolicies } from "@/app/registry-data";
import { Breadcrumb, PageHeader, StatusBadge, Timestamp } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function PoliciesPage() {
  const policies = listPolicies();

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "Policies" }]} />
      <PageHeader
        eyebrow="Governance Board"
        title="Policy Board"
        description="Operational safety rules that define registry-first discovery, hot-swap activation, rollback boundaries, and storage isolation."
        badge={<span className="font-mono text-xs text-slate-400">{policies.length} policies</span>}
      />

      <div className="grid gap-3.5 md:grid-cols-2">
        {policies.map((policy) => (
          <article
            key={policy.policy_id}
            className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5 transition hover:border-sky-400/30 hover:bg-slate-900/65"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/policies/${encodeURIComponent(policy.policy_id)}`}
                    className="font-mono text-base font-semibold text-white hover:text-sky-200"
                  >
                    {policy.policy_id}
                  </Link>
                  <div className="mt-1 font-mono text-xs uppercase text-amber-300/80">
                    Scope: {policy.scope}
                  </div>
                </div>
                <StatusBadge status={policy.status} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">{policy.summary}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-400">
                {policy.rules.slice(0, 3).map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
              <Timestamp iso={policy.updated_at} prefix="Updated" className="text-[11px] text-slate-500" />
              <Link
                href={`/policies/${encodeURIComponent(policy.policy_id)}`}
                className="font-medium text-sky-300 hover:underline"
              >
                Inspect rules ({policy.rules.length}) →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
