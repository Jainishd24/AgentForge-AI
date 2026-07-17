"use client";

import { useRef, useState } from "react";
import { useChatStore } from "@/store/chatStore";
import { ChatMessage } from "@/types/chat";
import { useAgentStore } from "@/store/agentStore";
import { usePromptStore } from "@/store/promptStore";
import { useEffect } from "react";
import { useDocumentStore } from "@/store/documentStore";


export default function ChatInput() {
  const [message, setMessage] = useState("");
  const prompt = usePromptStore((state) => state.prompt);
const clearPrompt = usePromptStore((state) => state.clearPrompt);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
const {
  uploaded,
  fileName,
  chunks,
} = useDocumentStore();

const addMessage = useChatStore((state) => state.addMessage);
const updateMessage = useChatStore((state) => state.updateMessage);

const isLoading = useChatStore((state) => state.isLoading);
const setLoading = useChatStore((state) => state.setLoading);

const runAgents = useAgentStore((state) => state.runAgents);
const resetAgents = useAgentStore((state) => state.resetAgents);

useEffect(() => {
  if (!prompt) return;

  queueMicrotask(() => {
    setMessage(prompt);
    clearPrompt();
    textareaRef.current?.focus();
  });
}, [prompt, clearPrompt]);

async function handleSubmit() {
  if (!message.trim()) return;
  resetAgents();

  const userMessage: ChatMessage = {
    id: crypto.randomUUID(),
    role: "user",
    content: message,
    createdAt: new Date(),
  };

  addMessage(userMessage);

  const currentMessage = message;

  setMessage("");

  try {
    setLoading(true);
    runAgents();
    console.log("========== DOCUMENT STORE ==========");
console.log("Uploaded:", uploaded);
console.log("File:", fileName);
console.log("Chunks:", chunks.length);
console.log("First Chunk:", chunks[0]);
console.log("==================================");
    const res = await fetch("/api/chat", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
  message: currentMessage,
document: {
  uploaded,
  fileName,
  chunks,
}
}),
});

if (!res.body) {
  throw new Error("No response body");
}

const reader = res.body.getReader();
const decoder = new TextDecoder();

let aiResponse = "";

const aiMessageId = crypto.randomUUID();

addMessage({
  id: aiMessageId,
  role: "assistant",
  content: "",
  createdAt: new Date(),
});

while (true) {
  const { done, value } = await reader.read();

  if (done) break;

  aiResponse += decoder.decode(value);

  updateMessage(aiMessageId, aiResponse);
}
    
  } 
 catch (error) {
  console.error(error);

  setLoading(false);

  addMessage({
    id: crypto.randomUUID(),
    role: "assistant",
    content: "❌ Something went wrong. Please try again.",
    createdAt: new Date(),
  });

} finally {
  setLoading(false);
  textareaRef.current?.focus();
}
}

  return (
    <div className="space-y-3">
      <textarea
        ref={textareaRef}
        className="w-full rounded-lg border p-4"
        rows={5}
        placeholder={
  isLoading
    ? "AgentForge AI is thinking..."
    : "Ask AgentForge AI anything..."
}
disabled={isLoading}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSubmit();
  }
}}
      />

      <button
        onClick={handleSubmit}
        disabled={isLoading}
        className="rounded-lg bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
      >
        {isLoading ? "Thinking..." : "Send"}
      </button>
    </div>
  );
}