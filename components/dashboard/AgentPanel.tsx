"use client";

import AgentCard from "./AgentCard";
import { useAgentStore } from "@/store/agentStore";

export default function AgentPanel() {
  const agents = useAgentStore((state) => state.agents);

  return (
    <div className="rounded-2xl border p-6">
      <h2 className="mb-4 text-xl font-bold">
        🤖 Active Agents
      </h2>

      <div className="space-y-3">
        {agents.map((agent) => (
          <AgentCard
            key={agent.id}
            agent={agent}
          />
        ))}
      </div>
    </div>
  );
}