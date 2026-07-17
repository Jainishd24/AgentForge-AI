"use client";

import { useChatStore } from "@/store/chatStore";
import ChatBubble from "./ChatBubble";
import { useEffect, useRef } from "react";
export default function ChatHistory() {
  const messages = useChatStore((state) => state.messages);
  const bottomRef = useRef<HTMLDivElement>(null);

useEffect(() => {
  bottomRef.current?.scrollIntoView({
    behavior: "smooth",
  });
}, [messages]);
  if (messages.length === 0) {
   return (
<div className="flex h-full items-center justify-center">
    <div className="text-center text-muted-foreground">
        🚀

        <p className="mt-4 text-lg font-medium">
            Start chatting with AgentForge AI
        </p>

        <p className="text-sm">
            Ask anything about programming,
            research,
            AI,
            or documents.
        </p>
    </div>
</div>
);
  }

  return (
    <div className="space-y-4 rounded-xl">
      {messages.map((message) => (
    <ChatBubble
        key={message.id}
        message={message}
    />
))}
<div ref={bottomRef} />
    </div>
  );
}