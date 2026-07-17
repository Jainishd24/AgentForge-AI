"use client";

import { Trash2, Download } from "lucide-react";
import { useChatStore } from "@/store/chatStore";

export default function ChatToolbar() {
  const messages = useChatStore((state) => state.messages);
  const clearMessages = useChatStore((state) => state.clearMessages);

  function exportChat() {
    const content = messages
      .map(
        (msg) =>
          `${msg.role.toUpperCase()}\n${msg.content}\n`
      )
      .join("\n------------------------\n");

    const blob = new Blob([content], {
      type: "text/plain",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "AgentForge-Chat.txt";

    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex items-center justify-between border-b p-4">
      <h2 className="text-lg font-semibold">
        💬 Chat
      </h2>

      <div className="flex gap-2">
        <button
          onClick={clearMessages}
          className="flex items-center gap-2 rounded-lg border px-3 py-2 hover:bg-muted"
        >
          <Trash2 size={16} />
          Clear
        </button>

        <button
          onClick={exportChat}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-white"
        >
          <Download size={16} />
          Export
        </button>
      </div>
    </div>
  );
}