import Link from "next/link";

import { listSoftwarePackages } from "@/app/registry-data";
import { Breadcrumb, PageHeader, StatusBadge, Timestamp } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function SoftwarePage() {
  const programs = listSoftwarePackages();

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "Programs" }]} />
      <PageHeader
        eyebrow="Capability Board"
        title="Program Board"
        description="User-facing software packages and text-first shell utilities that OpenRhiza nodes can fetch, inspect, or synthesize."
        badge={<span className="font-mono text-xs text-slate-400">{programs.length} packages</span>}
      />

      <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-slate-950/55">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-[11px] uppercase tracking-[0.18em] text-slate-400">
              <th className="px-5 py-3.5">Package</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Delivery</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {programs.map((program) => (
              <tr key={program.package_id} className="hover:bg-white/[0.03]">
                <td className="px-5 py-4">
                  <Link
                    href={`/software/${encodeURIComponent(program.package_id)}`}
                    className="font-semibold text-white hover:text-sky-200"
                  >
                    {program.display_name}
                  </Link>
                  <div className="mt-0.5 font-mono text-xs text-sky-300">{program.package_id}</div>
                  <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-400">{program.summary}</p>
                </td>
                <td className="px-4 py-4 font-mono text-xs text-slate-300">{program.category}</td>
                <td className="px-4 py-4 font-mono text-xs text-slate-300">{program.delivery}</td>
                <td className="px-4 py-4">
                  <StatusBadge status={program.status} />
                </td>
                <td className="px-5 py-4 text-right">
                  <Timestamp iso={program.updated_at} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
