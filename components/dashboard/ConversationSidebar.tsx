"use client";

import { Plus } from "lucide-react";
import { useConversationStore } from "@/store/conversationStore";
import { useChatStore } from "@/store/chatStore";
import { useAgentStore } from "@/store/agentStore";
import { useDocumentStore } from "@/store/documentStore";

export default function ConversationSidebar() {
  const {
    conversations,
    createConversation,
    currentConversationId,
    selectConversation,
  } = useConversationStore();
  const clearMessages = useChatStore((state) => state.clearMessages);
const resetAgents = useAgentStore((state) => state.resetAgents);
const clearDocument = useDocumentStore((state) => state.clearDocument);

  return (
    <div className="w-72 border-r p-4">
      <button
        onClick={() => {
  createConversation();
  clearMessages();
  resetAgents();
  clearDocument();
}}
        className="mb-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2 text-white"
      >
        <Plus size={18} />
        New Chat
      </button>

      <div className="space-y-2">
        {conversations.map((chat) => (
          <button
            key={chat.id}
            onClick={() => selectConversation(chat.id)}
            className={`w-full rounded-lg p-3 text-left ${
              currentConversationId === chat.id
                ? "bg-blue-100 dark:bg-blue-900"
                : "hover:bg-muted"
            }`}
          >
            {chat.title}
          </button>
        ))}
      </div>
    </div>
  );
}