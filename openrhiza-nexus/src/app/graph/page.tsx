import { getCapabilityGraph } from "@/app/registry-data";
import { CapabilityGraphView } from "@/components/CapabilityGraphView";
import { Breadcrumb, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function GraphPage() {
  const graph = getCapabilityGraph();

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "Capability Graph & HCL" }]} />
      <PageHeader
        eyebrow="Shared Memory Topology"
        title="Capability Graph & Hardware Matrix"
        description="Inspect how hardware match keys, Wasm/native drivers, sandbox skills, workflows, governance policies, and OS nodes interconnect across the OpenRhiza registry."
      />
      <CapabilityGraphView graph={graph} />
    </div>
  );
}
