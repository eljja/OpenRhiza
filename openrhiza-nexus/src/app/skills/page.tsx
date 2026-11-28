import Link from "next/link";

import { listAllSkillArtifactCounts, listSkills } from "@/app/registry-data";
import { Breadcrumb, PageHeader, StatusBadge, Timestamp } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function SkillsPage() {
  const skills = listSkills();
  const artifactCounts = listAllSkillArtifactCounts();

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "Skills" }]} />
      <PageHeader
        eyebrow="Capability Board"
        title="Skill Board"
        description="LLM-facing and Wasm sandbox unit abilities such as registry lookup, display compositor bootstrap, storage harness probes, and validation helpers."
        badge={<span className="font-mono text-xs text-slate-400">{skills.length} skills</span>}
      />

      <div className="grid gap-3.5 md:grid-cols-2">
        {skills.map((skill) => {
          const artifacts = artifactCounts[skill.skill_id] ?? 0;
          return (
            <article
              key={skill.skill_id}
              className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5 transition hover:border-sky-400/30 hover:bg-slate-900/65"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/skills/${encodeURIComponent(skill.skill_id)}`}
                      className="text-lg font-semibold text-white hover:text-sky-200"
                    >
                      {skill.display_name}
                    </Link>
                    <div className="mt-1 font-mono text-xs text-sky-300">{skill.skill_id}</div>
                  </div>
                  <StatusBadge status={skill.status} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{skill.summary}</p>
                {skill.recommended_for.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {skill.recommended_for.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs text-slate-400">
                <span className="font-mono">
                  {skill.category} · {skill.delivery} · {artifacts} Wasm
                </span>
                <div className="flex items-center gap-3">
                  <Timestamp iso={skill.updated_at} className="text-[11px] text-slate-500" />
                  <Link
                    href={`/skills/${encodeURIComponent(skill.skill_id)}`}
                    className="font-medium text-sky-300 hover:underline"
                  >
                    Inspect →
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
