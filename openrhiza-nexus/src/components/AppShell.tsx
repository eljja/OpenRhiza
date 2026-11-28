"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { CommandSearch } from "@/components/CommandSearch";

interface NavItem {
  href: string;
  label: string;
  tag?: string;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Overview",
    items: [
      { href: "/", label: "Mission Control" },
      { href: "/graph", label: "Capability Graph", tag: "HCL" },
      { href: "/api-explorer", label: "API Explorer", tag: "v1" },
    ],
  },
  {
    title: "Capabilities",
    items: [
      { href: "/drivers", label: "Drivers" },
      { href: "/skills", label: "Skills" },
      { href: "/software", label: "Programs" },
      { href: "/workflows", label: "Workflows" },
      { href: "/policies", label: "Policies" },
      { href: "/models", label: "LLM Models" },
    ],
  },
  {
    title: "Field Telemetry",
    items: [
      { href: "/nodes", label: "OS Nodes" },
      { href: "/evaluations", label: "Evaluations" },
    ],
  },
];

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 px-3 py-2"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/15 font-mono text-sm font-bold text-sky-200">
            OR
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">OpenRhiza Nexus</div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-sky-300/75">
              Registry · v1
            </div>
          </div>
        </Link>

        <nav className="mt-6 space-y-6">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="px-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                {group.title}
              </div>
              <ul className="mt-2 space-y-1">
                {group.items.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm transition ${
                          active
                            ? "border border-sky-400/25 bg-sky-400/12 font-medium text-white"
                            : "border border-transparent text-slate-300 hover:bg-white/[0.04] hover:text-white"
                        }`}
                      >
                        <span>{item.label}</span>
                        {item.tag ? (
                          <span className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-sky-200">
                            {item.tag}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-8 rounded-xl border border-white/[0.08] bg-slate-900/50 p-3 text-xs text-slate-400">
        <div className="flex items-center gap-2 font-medium text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Public Read-Only Surface
        </div>
        <p className="mt-1.5 leading-relaxed text-slate-400">
          Machine nodes sync over <span className="font-mono text-slate-300">/api/v1/*</span>.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/[0.07] bg-slate-950/65 px-3 py-5 backdrop-blur lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-72 border-r border-white/10 bg-[#060f1e] px-3 py-5"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#040a16]/80 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200 hover:bg-white/10 lg:hidden"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex w-56 items-center justify-between rounded-xl border border-white/10 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-400 transition hover:border-sky-400/35 hover:text-slate-200 sm:w-80"
            >
              <span className="flex items-center gap-2 truncate">
                <svg className="h-3.5 w-3.5 shrink-0 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                Search capabilities, match keys...
              </span>
              <kbd className="hidden rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/api/health"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-200 transition hover:bg-emerald-500/20"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              API Health
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>

      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
