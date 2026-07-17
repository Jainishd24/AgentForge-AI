"use client";

import { useChatStore } from "@/store/chatStore";
import ChatBubble from "./ChatBubble";

export default function ChatMessages() {
  const messages = useChatStore((state) => state.messages);

  return (
    <div className="space-y-2">
      {messages.map((message) => (
        <ChatBubble
          key={message.id}
          message={message}
        />
      ))}
    </div>
  );
}