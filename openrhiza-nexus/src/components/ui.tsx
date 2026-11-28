import Link from "next/link";
import type { ReactNode } from "react";

import { formatRelativeTime, formatUtcTimestamp } from "@/lib/format";

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  let tone = "border-slate-400/25 bg-slate-500/10 text-slate-300";
  let dot = "bg-slate-400";

  if (["verified", "online", "available", "active"].includes(normalized)) {
    tone = "border-emerald-400/30 bg-emerald-500/10 text-emerald-200";
    dot = "bg-emerald-400";
  } else if (["testing", "idle", "limited"].includes(normalized)) {
    tone = "border-amber-400/30 bg-amber-500/10 text-amber-200";
    dot = "bg-amber-400";
  } else if (["proposed", "planned", "draft"].includes(normalized)) {
    tone = "border-sky-400/30 bg-sky-500/10 text-sky-200";
    dot = "bg-sky-400";
  } else if (["offline", "error", "deprecated"].includes(normalized)) {
    tone = "border-rose-400/25 bg-rose-500/10 text-rose-300";
    dot = "bg-rose-400";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.16em] ${tone}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

export function ScoreBar({
  label,
  value,
  compact = false,
}: {
  label: string;
  value: number;
  compact?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const barTone =
    clamped >= 85
      ? "bg-emerald-400"
      : clamped >= 70
        ? "bg-sky-400"
        : clamped >= 50
          ? "bg-amber-400"
          : "bg-rose-400";

  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <div className="flex items-center justify-between text-xs">
        <span className="uppercase tracking-[0.16em] text-slate-400">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-white">{clamped}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${barTone}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}

export function Timestamp({
  iso,
  prefix,
  className = "text-xs text-slate-400",
}: {
  iso: string;
  prefix?: string;
  className?: string;
}) {
  return (
    <time dateTime={iso} title={formatUtcTimestamp(iso)} className={className}>
      {prefix ? `${prefix} ` : ""}
      {formatRelativeTime(iso)}
    </time>
  );
}

export function Breadcrumb({
  items,
}: {
  items: Array<{ label: string; href?: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
      <Link href="/" className="transition hover:text-sky-200">
        Nexus
      </Link>
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-2">
          <span className="text-slate-600">/</span>
          {item.href ? (
            <Link href={item.href} className="transition hover:text-sky-200">
              {item.label}
            </Link>
          ) : (
            <span className="font-mono text-slate-200">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  badge,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-6 backdrop-blur md:p-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-sky-300/80">
            {eyebrow}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">{title}</h1>
            {badge}
          </div>
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-300">{description}</p>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
