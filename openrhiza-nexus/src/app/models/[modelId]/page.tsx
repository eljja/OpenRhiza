import { notFound } from "next/navigation";

import { getModel } from "@/app/registry-data";
import { CopyButton } from "@/components/CopyButton";
import { Breadcrumb, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ModelDetailPage({
  params,
}: {
  params: Promise<{ modelId: string }>;
}) {
  const { modelId } = await params;
  const model = getModel(modelId);

  if (!model) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb items={[{ label: "LLM Models", href: "/models" }, { label: model.model_id }]} />

      <header className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-6 md:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-white md:text-3xl">{model.display_name}</h1>
          <StatusBadge status={model.status} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5 font-mono text-xs text-slate-400">
          <code className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 text-sky-200">
            {model.model_id}
          </code>
          <CopyButton value={model.model_id} label="Copy Model ID" />
          <span>{model.provider}</span>
          <span>·</span>
          <span>{model.mode}</span>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300">{model.summary}</p>
      </header>

      <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">Recommended For</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {model.recommended_for.map((item) => (
            <span
              key={item}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200"
            >
              {item}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
