"use client";

import { Agent } from "@/types/agent";

interface Props {
  agent: Agent;
}

export default function AgentCard({ agent }: Props) {
  const colors = {
    idle: "bg-gray-200",
    running: "bg-yellow-400 animate-pulse",
    completed: "bg-green-500",
    error: "bg-red-500",
  };

  return (
    <div className="flex items-center justify-between rounded-xl border p-4">
      <div>
        <h3 className="font-semibold">
          {agent.icon} {agent.name}
        </h3>

        <p className="text-sm text-muted-foreground">
          {agent.description}
        </p>
      </div>

      <div
        className={`h-3 w-3 rounded-full ${colors[agent.status]}`}
      />
    </div>
  );
}