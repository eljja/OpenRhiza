import type { Metadata } from "next";

import { AppShell } from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "OpenRhiza Nexus · Capability Registry",
    template: "%s · OpenRhiza Nexus",
  },
  description:
    "Shared operational memory, capability graph, and machine API registry for OpenRhiza AI-native OS nodes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
