export type Role = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;

  liked?: boolean;
  disliked?: boolean;
}

export interface ChatRequest {
  message: string;
  agent: "planner" | "research" | "developer" | "reviewer";
}

export interface ChatResponse {
  message: ChatMessage;
}