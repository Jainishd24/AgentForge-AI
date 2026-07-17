import { create } from "zustand";
import { Agent } from "@/types/agent";

interface AgentStore {
  agents: Agent[];

  setStatus: (id: string, status: Agent["status"]) => void;

  resetAgents: () => void;

  runAgents: () => Promise<void>;
}

const defaultAgents: Agent[] = [
  {
    id: "planner",
    name: "Planner",
    description: "Breaks the task into steps",
    icon: "🧠",
    status: "idle",
  },
  {
    id: "research",
    name: "Research",
    description: "Collects information",
    icon: "🔍",
    status: "idle",
  },
  {
    id: "writer",
    name: "Writer",
    description: "Creates the response",
    icon: "✍️",
    status: "idle",
  },
  {
    id: "reviewer",
    name: "Reviewer",
    description: "Checks the final answer",
    icon: "✅",
    status: "idle",
  },
];

export const useAgentStore = create<AgentStore>((set) => ({
  agents: defaultAgents,

  setStatus: (id, status) =>
    set((state) => ({
      agents: state.agents.map((agent) =>
        agent.id === id
          ? { ...agent, status }
          : agent
      ),
    })),

  resetAgents: () =>
    set({
      agents: defaultAgents,
    }),

  runAgents: async () => {
    const ids = ["planner", "research", "writer", "reviewer"];

    for (const id of ids) {
      set((state) => ({
        agents: state.agents.map((agent) =>
          agent.id === id
            ? { ...agent, status: "running" }
            : agent
        ),
      }));

      await new Promise((resolve) => setTimeout(resolve, 800));

      set((state) => ({
        agents: state.agents.map((agent) =>
          agent.id === id
            ? { ...agent, status: "completed" }
            : agent
        ),
      }));
    }
  },
}));