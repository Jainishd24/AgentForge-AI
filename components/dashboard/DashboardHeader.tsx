"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";

export default function DashboardHeader() {
  return (
    <header className="flex h-16 items-center border-b px-6">
      <SidebarTrigger />

      <h1 className="ml-4 text-xl font-semibold">
        AgentForge AI Dashboard
      </h1>
    </header>
  );
}