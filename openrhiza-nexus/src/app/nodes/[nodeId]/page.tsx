import Link from "next/link";
import { notFound } from "next/navigation";

import { getNode, listEvaluationsPaginated } from "@/app/registry-data";
import { CopyButton } from "@/components/CopyButton";
import { Breadcrumb, StatusBadge, Timestamp } from "@/components/ui";
import { formatByteSize } from "@/lib/format";
import { computeNodeLiveness } from "@/lib/node-liveness";
import type { HardwareDevice, MachineProfile } from "@/lib/openrhiza-v1";

export const dynamic = "force-dynamic";

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default async function NodeDetailPage({
  params,
}: {
  params: Promise<{ nodeId: string }>;
}) {
  const { nodeId } = await params;
  const node = getNode(nodeId);

  if (!node) {
    notFound();
  }

  const liveStatus = computeNodeLiveness(node.last_seen, node.status);
  const profile = safeParseJson<Partial<MachineProfile>>(node.machine_profile_json, {});
  const devices = safeParseJson<HardwareDevice[]>(node.devices_json, []);
  const evaluations = listEvaluationsPaginated({ nodeId, page: 1, pageSize: 25 });

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb items={[{ label: "OS Nodes", href: "/nodes" }, { label: node.node_id }]} />

      <header className="rounded-2xl border border-white/[0.08] bg-slate-950/60 p-6 backdrop-blur md:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="break-all font-mono text-xl font-semibold text-white md:text-2xl">
            {node.node_id}
          </h1>
          <StatusBadge status={liveStatus} />
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] uppercase text-slate-300">
            Trust: {node.trust_tier}
          </span>
        </div>

        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
            <div className="uppercase tracking-[0.16em] text-slate-500">OS Version</div>
            <div className="mt-1 font-mono text-sm text-white">{node.os_version || "unknown"}</div>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
            <div className="uppercase tracking-[0.16em] text-slate-500">Last Heartbeat</div>
            <Timestamp iso={node.last_seen} className="mt-1 block font-mono text-sm text-white" />
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
            <div className="uppercase tracking-[0.16em] text-slate-500">TPM Attestation</div>
            <div className="mt-1 font-mono text-sm text-white">{node.tpm_present ? "Enabled" : "Software Key"}</div>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
            <div className="uppercase tracking-[0.16em] text-slate-500">Evaluations Sent</div>
            <div className="mt-1 font-mono text-sm tabular-nums text-white">{evaluations.total}</div>
          </div>
        </div>

        {node.hardware_fingerprint ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <code className="rounded-lg border border-sky-400/20 bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-200">
              {node.hardware_fingerprint}
            </code>
            <CopyButton value={node.hardware_fingerprint} label="Copy Fingerprint" />
          </div>
        ) : null}

        {node.note ? <p className="mt-3 text-sm leading-relaxed text-slate-300">{node.note}</p> : null}
      </header>

      {/* Machine Profile & Transport Capabilities */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Machine Profile
          </h2>
          {profile.cpu || profile.memory || profile.network ? (
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <dt className="text-slate-500">CPU Vendor</dt>
                <dd className="mt-1 font-mono text-white">{profile.cpu?.vendor ?? "—"}</dd>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <dt className="text-slate-500">Logical Cores</dt>
                <dd className="mt-1 font-mono text-white">{profile.cpu?.logical_cores ?? "—"}</dd>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <dt className="text-slate-500">Memory</dt>
                <dd className="mt-1 font-mono text-white">
                  {profile.memory?.total_bytes ? formatByteSize(profile.memory.total_bytes) : "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <dt className="text-slate-500">Network MACs</dt>
                <dd className="mt-1 font-mono text-white">
                  {profile.network?.mac_addresses?.length ? profile.network.mac_addresses.join(", ") : "—"}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-xs text-slate-400">
              No hardware profile submitted yet via <code className="text-sky-300">POST /api/v1/hardware/report</code>.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Transport Capabilities
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {node.transport_capabilities.length === 0 ? (
              <p className="text-xs text-slate-400">None declared.</p>
            ) : (
              node.transport_capabilities.map((cap) => (
                <span
                  key={cap}
                  className="rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 font-mono text-xs text-sky-200"
                >
                  {cap}
                </span>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Reported Hardware Devices */}
      <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
          Reported Hardware Devices ({devices.length})
        </h2>
        {devices.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">No PCI/USB/storage devices reported by this node yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase text-slate-400">
                  <th className="py-2 pr-4">Bus</th>
                  <th className="py-2 pr-4">Vendor : Device</th>
                  <th className="py-2 pr-4">Class / Subclass</th>
                  <th className="py-2">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-slate-200">
                {devices.map((dev, idx) => (
                  <tr key={`${dev.bus_type}:${dev.vendor_id}:${dev.device_id}:${idx}`}>
                    <td className="py-2.5 pr-4 uppercase text-sky-300">{dev.bus_type}</td>
                    <td className="py-2.5 pr-4">
                      {dev.vendor_id}:{dev.device_id}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-400">
                      {[dev.class_code, dev.subclass, dev.prog_if].filter(Boolean).join("/") || "—"}
                    </td>
                    <td className="py-2.5 text-slate-400">
                      {dev.bus !== undefined ? `bus ${dev.bus} slot ${dev.slot ?? 0}` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Node Evaluations */}
      <section className="rounded-2xl border border-white/[0.08] bg-slate-950/55 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Field Evaluations ({evaluations.total})
          </h2>
          {evaluations.total > 25 ? (
            <Link
              href={`/evaluations?q=${encodeURIComponent(node.node_id)}`}
              className="text-xs text-sky-300 hover:underline"
            >
              Browse all in Evaluation Board →
            </Link>
          ) : null}
        </div>
        <div className="mt-4 space-y-3">
          {evaluations.items.length === 0 ? (
            <p className="text-sm text-slate-400">No evaluations recorded yet.</p>
          ) : (
            evaluations.items.map((evaluation) => {
              const isDriver = evaluation.subject.toLowerCase().startsWith("driver:");
              return (
                <article
                  key={evaluation.evaluation_id}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    {isDriver ? (
                      <Link
                        href={`/drivers/${encodeURIComponent(evaluation.driver_id)}`}
                        className="font-medium text-sky-200 hover:underline"
                      >
                        {evaluation.subject}
                      </Link>
                    ) : (
                      <span className="font-medium text-white">{evaluation.subject}</span>
                    )}
                    <div className="flex items-center gap-3 font-mono text-slate-300">
                      <span>S:{evaluation.stability_score}</span>
                      <span>P:{evaluation.performance_score}</span>
                      <Timestamp iso={evaluation.created_at} className="text-xs text-slate-500" />
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{evaluation.note}</p>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
