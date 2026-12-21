export const MAX_FILE = 4 * 1024 * 1024;
export const MAX_PAGES = 250;
export const MAX_CHARS = 300_000;
export const CHUNK_SIZE = 1100;
export const MAX_SOURCES = 5;
export const MAX_QUESTION = 2400;
export const FALLBACK =
  "I couldn't find a matching passage. Try a specific name, number or phrase from the document.";
export const SAMPLE_NAME = "Wind-farm-review.pdf";
export const SAMPLE_QUESTION = "How much did energy output increase?";

export function fileProblem(file: Pick<File, "size" | "name">) {
  if (!/\.(pdf|txt|md)$/i.test(file.name))
    return "Choose a PDF, TXT or Markdown (.md) file.";
  if (!file.size) return "This file is empty. Choose a file with text.";
  if (file.size > MAX_FILE) return "Choose a file up to 4 MB.";
}
