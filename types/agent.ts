export type AgentStatus =
  | "idle"
  | "running"
  | "completed"
  | "error";

export interface Agent {
  id: string;
  name: string;
  description: string;
  icon: string;
  status: AgentStatus;
}