import { create } from "zustand";

interface PromptStore {
  prompt: string;

  setPrompt: (prompt: string) => void;
  clearPrompt: () => void;
}

export const usePromptStore = create<PromptStore>((set) => ({
  prompt: "",

  setPrompt: (prompt) =>
    set({
      prompt,
    }),

  clearPrompt: () =>
    set({
      prompt: "",
    }),
}));