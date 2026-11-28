import { notFound } from "next/navigation";

import { getSkill, listSkillArtifactsForSkill } from "@/app/registry-data";
import { CopyButton } from "@/components/CopyButton";
import { Breadcrumb, StatusBadge, Timestamp } from "@/components/ui";
import { formatByteSize } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SkillDetailPage({
  params,
}: {
  params: Promise<{ skillId: string }>;
}) {
  const { skillId } = await params;
  const skill = getSkill(skillId);
  if (!skill) {
    notFound();
  }

  const artifacts = listSkillArtifactsForSkill(skillId);
  const downloadCurl = `curl -X POST https://openrhiza.com/api/v1/skill/download -H "Content-Type: application/json" -d '{"protocol_version":"v1","node_id":"inspector","skill_id":"${skill.skill_id}"}'`;

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb items={[{ label: "Skills", href: "/skills" }, { label: skill.skill_id }]} />

      <header className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-6 md:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-white md:text-3xl">{skill.display_name}</h1>
          <StatusBadge status={skill.status} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <code className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-200">
            {skill.skill_id}
          </code>
          <CopyButton value={skill.skill_id} label="Copy ID" />
          <CopyButton value={downloadCurl} label="Copy Download curl" />
        </div>
        <div className="mt-3 flex flex-wrap gap-3 font-mono text-xs text-slate-400">
          <span>Category: {skill.category}</span>
          <span>·</span>
          <span>Delivery: {skill.delivery}</span>
          <span>·</span>
          <Timestamp iso={skill.updated_at} prefix="Updated" />
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">{skill.summary}</p>
        {skill.recommended_for.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {skill.recommended_for.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </header>

      <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
          Wasm Binary Artifacts ({artifacts.length})
        </h2>
        {artifacts.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No downloadable Wasm binary registered for this skill.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {artifacts.map((art, idx) => (
              <article key={art.artifact_id} className="rounded-xl border border-white/[0.08] bg-slate-900/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {idx === 0 ? (
                      <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-200">
                        Active
                      </span>
                    ) : null}
                    <span className="font-mono text-xs font-medium text-white">{art.artifact_id}</span>
                    <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-sky-200">
                      {art.source_type}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-300">{formatByteSize(art.byte_size)}</span>
                    <CopyButton value={art.sha256} label="Copy SHA-256" />
                  </div>
                </div>
                <div className="mt-2 font-mono text-[11px] text-slate-400">
                  SHA-256: <span className="text-slate-300">{art.sha256}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-500">
                  <span>Header magic: 0x{art.magic_hex || "00"}</span>
                  <span>·</span>
                  <Timestamp iso={art.created_at} className="text-[11px] text-slate-500" />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
