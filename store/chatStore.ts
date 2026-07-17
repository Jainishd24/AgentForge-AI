import { create } from "zustand";
import { ChatMessage } from "@/types/chat";

interface ChatStore {
  messages: ChatMessage[];
  isLoading: boolean;

  addMessage: (message: ChatMessage) => void;
  updateMessage: (id: string, content: string) => void;
  clearMessages: () => void;
  setLoading: (loading: boolean) => void;
  toggleLike: (id: string) => void;
toggleDislike: (id: string) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  isLoading: false,

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),

  updateMessage: (id, content) =>
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === id
          ? {
              ...msg,
              content,
            }
          : msg
      ),
    })),

  clearMessages: () =>
    set({
      messages: [],
    }),

  setLoading: (loading) =>
    set({
      isLoading: loading,
    }),
    toggleLike: (id) =>
  set((state) => ({
    messages: state.messages.map((msg) =>
      msg.id === id
        ? {
            ...msg,
            liked: !msg.liked,
            disliked: false,
          }
        : msg
    ),
  })),

toggleDislike: (id) =>
  set((state) => ({
    messages: state.messages.map((msg) =>
      msg.id === id
        ? {
            ...msg,
            disliked: !msg.disliked,
            liked: false,
          }
        : msg
    ),
  })),
}));
