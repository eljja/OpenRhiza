"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  status: string;
  kind: "driver" | "skill" | "software" | "workflow" | "policy" | "model" | "node";
}

interface SearchApiResponse {
  success: boolean;
  data?: {
    query: string;
    total: number;
    drivers: SearchHit[];
    skills: SearchHit[];
    software: SearchHit[];
    workflows: SearchHit[];
    policies: SearchHit[];
    models: SearchHit[];
    nodes: SearchHit[];
  };
}

const KIND_STYLE: Record<SearchHit["kind"], string> = {
  driver: "text-sky-300 border-sky-400/30 bg-sky-500/10",
  skill: "text-violet-300 border-violet-400/30 bg-violet-500/10",
  software: "text-cyan-300 border-cyan-400/30 bg-cyan-500/10",
  workflow: "text-emerald-300 border-emerald-400/30 bg-emerald-500/10",
  policy: "text-amber-300 border-amber-400/30 bg-amber-500/10",
  model: "text-pink-300 border-pink-400/30 bg-pink-500/10",
  node: "text-teal-300 border-teal-400/30 bg-teal-500/10",
};

export function CommandSearch({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(query)}&limit=5`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as SearchApiResponse;
        if (json.success && json.data) {
          const combined: SearchHit[] = [
            ...json.data.drivers,
            ...json.data.skills,
            ...json.data.nodes,
            ...json.data.workflows,
            ...json.data.policies,
            ...json.data.software,
            ...json.data.models,
          ];
          setHits(combined);
          setActiveIndex(0);
        }
      } catch {
        // Ignore aborted fetches
      } finally {
        setLoading(false);
      }
    }, 120);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const safeActiveIndex = useMemo(
    () => (hits.length === 0 ? 0 : Math.min(activeIndex, hits.length - 1)),
    [activeIndex, hits.length],
  );

  if (!open) return null;

  function selectHit(hit: SearchHit) {
    onClose();
    setQuery("");
    router.push(hit.href);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/75 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search OpenRhiza Registry"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-sky-300/20 bg-[#081223] shadow-[0_30px_100px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <svg
            className="h-4 w-4 shrink-0 text-sky-300"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((prev) => (hits.length ? (prev + 1) % hits.length : 0));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((prev) => (hits.length ? (prev - 1 + hits.length) % hits.length : 0));
              } else if (e.key === "Enter" && hits[safeActiveIndex]) {
                e.preventDefault();
                selectHit(hits[safeActiveIndex]);
              }
            }}
            placeholder="Search drivers, pci:8086:100e, skills, workflows, policies, nodes..."
            className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {loading && hits.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-400">Searching registry...</div>
          ) : hits.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-400">
              No matching records for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul className="space-y-1">
              {hits.map((hit, idx) => {
                const active = idx === safeActiveIndex;
                return (
                  <li key={`${hit.kind}:${hit.id}`}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectHit(hit)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition ${
                        active ? "bg-sky-400/15 text-white" : "text-slate-200 hover:bg-white/5"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${KIND_STYLE[hit.kind]}`}
                          >
                            {hit.kind}
                          </span>
                          <span className="truncate text-sm font-medium">{hit.title}</span>
                        </div>
                        <div className="mt-1 truncate font-mono text-xs text-slate-400">
                          {hit.subtitle}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-400">
                        {hit.status}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-slate-950/60 px-4 py-2 text-[11px] text-slate-500">
          <span>↑↓ Navigate · ↵ Open · ESC Close</span>
          <span className="font-mono">{hits.length} results</span>
        </div>
      </div>
    </div>
  );
}
