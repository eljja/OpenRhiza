import { notFound } from "next/navigation";

import { getSoftwarePackage } from "@/app/registry-data";
import { CopyButton } from "@/components/CopyButton";
import { Breadcrumb, StatusBadge, Timestamp } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SoftwareDetailPage({
  params,
}: {
  params: Promise<{ packageId: string }>;
}) {
  const { packageId } = await params;
  const software = getSoftwarePackage(packageId);

  if (!software) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb items={[{ label: "Programs", href: "/software" }, { label: software.package_id }]} />

      <header className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-6 md:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-white md:text-3xl">{software.display_name}</h1>
          <StatusBadge status={software.status} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <code className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-200">
            {software.package_id}
          </code>
          <CopyButton value={software.package_id} label="Copy Package ID" />
          <Timestamp iso={software.updated_at} prefix="Updated" />
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300">{software.summary}</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
          <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Category</div>
          <div className="mt-2 font-mono text-lg text-white">{software.category}</div>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
          <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Delivery Mode</div>
          <div className="mt-2 font-mono text-lg text-white">{software.delivery}</div>
        </div>
      </section>
    </div>
  );
}
