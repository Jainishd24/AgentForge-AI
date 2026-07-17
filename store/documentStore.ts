import { create } from "zustand";

interface DocumentStore {
  fileName: string;
  text: string;
  chunks: string[];
  uploaded: boolean;

  setDocument: (
    fileName: string,
    text: string,
    chunks: string[]
  ) => void;

  clearDocument: () => void;
}

export const useDocumentStore = create<DocumentStore>((set) => ({
 fileName: "",
text: "",
chunks: [],
uploaded: false,

  setDocument: (fileName, text, chunks) =>
  set({
    fileName,
    text,
    chunks,
    uploaded: true,
  }),

clearDocument: () =>
  set({
    fileName: "",
    text: "",
    chunks: [],
    uploaded: false,
  }),
}));