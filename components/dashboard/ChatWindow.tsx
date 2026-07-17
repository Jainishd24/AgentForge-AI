"use client";

import ChatHistory from "./ChatHistory";
import ChatInput from "./ChatInput";
import ChatToolbar from "./ChatToolbar";

export default function ChatWindow() {
  return (
    <div className="flex h-[650px] flex-col rounded-2xl border bg-background shadow-sm">

      <ChatToolbar />

      {/* Messages */}

      <div className="flex-1 overflow-y-auto scroll-smooth p-6">
        <ChatHistory />
      </div>

      {/* Input */}

      <div className="border-t p-4">
        <ChatInput />
      </div>

    </div>
  );
}