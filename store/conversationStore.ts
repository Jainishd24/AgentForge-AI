import { create } from "zustand";
import { Conversation } from "@/types/conversation";
import { ChatMessage } from "@/types/chat";

interface ConversationStore {
  conversations: Conversation[];
  currentConversationId: string | null;

  createConversation: () => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;

  addMessageToConversation: (
    conversationId: string,
    message: ChatMessage
  ) => void;

  updateMessageInConversation: (
    conversationId: string,
    messageId: string,
    content: string
  ) => void;
}

const firstConversationId = crypto.randomUUID();

export const useConversationStore = create<ConversationStore>((set) => ({
  conversations: [
    {
      id: firstConversationId,
      title: "New Chat",
      messages: [],
      createdAt: new Date(),
    },
  ],

  currentConversationId: firstConversationId,

  createConversation: () => {
    const id = crypto.randomUUID();

    const conversation: Conversation = {
      id,
      title: "New Chat",
      messages: [],
      createdAt: new Date(),
    };

    set((state) => ({
      conversations: [conversation, ...state.conversations],
      currentConversationId: id,
    }));

    return id;
  },

  selectConversation: (id) =>
    set({
      currentConversationId: id,
    }),

  deleteConversation: (id) =>
    set((state) => ({
      conversations: state.conversations.filter(
        (chat) => chat.id !== id
      ),
    })),

  addMessageToConversation: (conversationId, message) =>
    set((state) => ({
      conversations: state.conversations.map((chat) =>
        chat.id === conversationId
          ? {
              ...chat,
              messages: [...chat.messages, message],
            }
          : chat
      ),
    })),

  updateMessageInConversation: (
    conversationId,
    messageId,
    content
  ) =>
    set((state) => ({
      conversations: state.conversations.map((chat) =>
        chat.id === conversationId
          ? {
              ...chat,
              messages: chat.messages.map((msg) =>
                msg.id === messageId
                  ? {
                      ...msg,
                      content,
                    }
                  : msg
              ),
            }
          : chat
      ),
    })),
}));