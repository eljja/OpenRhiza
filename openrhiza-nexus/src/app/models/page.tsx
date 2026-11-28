import Link from "next/link";

import { listModels } from "@/app/registry-data";
import { Breadcrumb, PageHeader, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function ModelsPage() {
  const models = listModels();

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "LLM Models" }]} />
      <PageHeader
        eyebrow="Inference Surface"
        title="LLM Board"
        description="Remote and planned inference gateway endpoints used by OpenRhiza nodes for driver synthesis, planning, and registry reasoning."
        badge={<span className="font-mono text-xs text-slate-400">{models.length} models</span>}
      />

      <div className="grid gap-4">
        {models.map((model) => (
          <article
            key={model.model_id}
            className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5 transition hover:border-sky-400/30 hover:bg-slate-900/65"
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/models/${encodeURIComponent(model.model_id)}`}
                    className="text-lg font-semibold text-white hover:text-sky-200"
                  >
                    {model.display_name}
                  </Link>
                  <StatusBadge status={model.status} />
                </div>
                <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-xs text-slate-400">
                  <span>{model.provider}</span>
                  <span>·</span>
                  <span>{model.mode}</span>
                  <span>·</span>
                  <span className="text-sky-300">{model.model_id}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{model.summary}</p>
                <div className="mt-3">
                  <Link
                    href={`/models/${encodeURIComponent(model.model_id)}`}
                    className="text-xs font-medium text-sky-300 hover:underline"
                  >
                    Inspect model →
                  </Link>
                </div>
              </div>

              <div className="min-w-[220px] rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
                <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Recommended For</div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {model.recommended_for.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-slate-200"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
