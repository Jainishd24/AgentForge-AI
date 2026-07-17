import type { ReactNode } from "react";

import ConversationSidebar from "@/components/dashboard/ConversationSidebar";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  return (
    <div className="flex h-screen">
      <ConversationSidebar />

      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}