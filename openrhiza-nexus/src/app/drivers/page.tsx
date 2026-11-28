import { listDriversWithStats } from "@/app/registry-data";
import { DriversFilterBoard } from "@/components/DriversFilterBoard";
import { Breadcrumb, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function DriversPage() {
  const drivers = listDriversWithStats();

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "Drivers" }]} />
      <PageHeader
        eyebrow="Capability Board"
        title="Driver Board"
        description="Hardware-facing capability records with single-query aggregated votes, artifact revision counts, and field evaluation telemetry."
      />
      <DriversFilterBoard drivers={drivers} />
    </div>
  );
}
