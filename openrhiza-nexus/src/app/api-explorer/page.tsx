import { ApiExplorerClient } from "@/components/ApiExplorerClient";
import { Breadcrumb, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function ApiExplorerPage() {
  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb items={[{ label: "API Explorer" }]} />
      <PageHeader
        eyebrow="Machine Surface · Protocol v1"
        title="Interactive OS Capability API Explorer"
        description="Test read/discovery/download endpoints live against openrhiza.com and copy curl commands for bare-metal or QEMU OS integration. Write endpoints remain protected and non-executable from the public browser."
      />
      <ApiExplorerClient />
    </div>
  );
}
