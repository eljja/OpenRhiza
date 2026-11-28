"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { DriverWithStats } from "@/app/registry-data";
import { ScoreBar, StatusBadge, Timestamp } from "@/components/ui";
import { extractBusPrefix } from "@/lib/format";

type SortKey = "updated" | "stability" | "performance" | "votes" | "artifacts";

export function DriversFilterBoard({ drivers }: { drivers: DriverWithStats[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [busFilter, setBusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("updated");

  const buses = useMemo(() => {
    const set = new Set<string>();
    for (const d of drivers) set.add(extractBusPrefix(d.match_key));
    return ["all", ...Array.from(set).sort()];
  }, [drivers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = drivers.filter((d) => {
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (busFilter !== "all" && extractBusPrefix(d.match_key) !== busFilter) return false;
      if (!q) return true;
      return (
        d.display_name.toLowerCase().includes(q) ||
        d.driver_id.toLowerCase().includes(q) ||
        d.match_key.toLowerCase().includes(q) ||
        d.hardware.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "stability") return b.stability_score - a.stability_score;
      if (sortBy === "performance") return b.performance_score - a.performance_score;
      if (sortBy === "votes") return b.votes.score - a.votes.score;
      if (sortBy === "artifacts") return b.artifact_count - a.artifact_count;
      return b.updated_at.localeCompare(a.updated_at);
    });
  }, [drivers, query, statusFilter, busFilter, sortBy]);

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-slate-950/60 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, match key (pci:8086:100e), hardware..."
            className="w-full rounded-xl border border-white/10 bg-slate-900/75 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none sm:w-72"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2 text-xs text-slate-200 focus:border-sky-400/50 focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="verified">Verified</option>
            <option value="testing">Testing</option>
            <option value="proposed">Proposed</option>
          </select>
          <select
            value={busFilter}
            onChange={(e) => setBusFilter(e.target.value)}
            aria-label="Filter by bus"
            className="rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2 text-xs text-slate-200 focus:border-sky-400/50 focus:outline-none"
          >
            {buses.map((bus) => (
              <option key={bus} value={bus}>
                {bus === "all" ? "All buses" : `Bus: ${bus.toUpperCase()}`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-mono text-slate-400">
            {filtered.length}/{drivers.length}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort drivers"
            className="rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2 text-xs text-slate-200 focus:border-sky-400/50 focus:outline-none"
          >
            <option value="updated">Sort: Recently Updated</option>
            <option value="stability">Sort: Stability Score</option>
            <option value="performance">Sort: Performance Score</option>
            <option value="votes">Sort: Vote Score</option>
            <option value="artifacts">Sort: Artifact Revisions</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-10 text-center text-sm text-slate-400">
          No drivers match the current filter criteria.
        </div>
      ) : (
        <div className="grid gap-3.5">
          {filtered.map((driver) => (
            <article
              key={driver.driver_id}
              className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5 transition hover:border-sky-400/30 hover:bg-slate-900/65"
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/drivers/${encodeURIComponent(driver.driver_id)}`}
                      className="text-lg font-semibold text-white hover:text-sky-200"
                    >
                      {driver.display_name}
                    </Link>
                    <StatusBadge status={driver.status} />
                    <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] uppercase text-slate-300">
                      {extractBusPrefix(driver.match_key)}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-xs text-sky-300">
                    <span>{driver.match_key}</span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400">{driver.delivery_type}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{driver.hardware}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{driver.summary}</p>

                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <Link
                      href={`/drivers/${encodeURIComponent(driver.driver_id)}`}
                      className="font-medium text-sky-300 hover:underline"
                    >
                      Inspect artifacts &amp; telemetry →
                    </Link>
                    <span className="font-mono text-slate-400">{driver.artifact_count} artifacts</span>
                    <span className="font-mono text-slate-400">{driver.evaluation_count} evals</span>
                    <span className="font-mono text-slate-400">{driver.comment_count} comments</span>
                    <Timestamp iso={driver.updated_at} prefix="Updated" className="text-xs text-slate-500" />
                  </div>
                </div>

                <div className="grid w-full shrink-0 gap-2.5 sm:grid-cols-3 lg:w-72 lg:grid-cols-1">
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
                    <ScoreBar label="Stability" value={driver.stability_score} compact />
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
                    <ScoreBar label="Performance" value={driver.performance_score} compact />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2 text-xs">
                    <span className="uppercase tracking-[0.16em] text-slate-400">Votes</span>
                    <span className="font-mono tabular-nums">
                      <span className="text-emerald-300">+{driver.votes.upvotes}</span>
                      <span className="mx-1 text-slate-600">/</span>
                      <span className="text-rose-300">-{driver.votes.downvotes}</span>
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
