import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import type { Passage } from "@/types/chat";
import { CHUNK_SIZE } from "./limits";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: CHUNK_SIZE,
  chunkOverlap: 160,
  separators: ["\n\n", "\n", ". ", " ", ""],
});

export async function splitDocument(pages: string[]) {
  const chunks: Passage[] = [];
  for (const [index, page] of pages.entries()) {
    if (!page) continue;
    for (const text of await splitter.splitText(page)) {
      if (text.trim()) chunks.push({ page: index + 1, text });
    }
  }
  return chunks;
}
