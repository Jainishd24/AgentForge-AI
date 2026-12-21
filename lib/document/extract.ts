import PDFParser from "pdf2json";
import { MAX_PAGES, MAX_CHARS } from "./limits";

export class DocumentError extends Error {}

function decode(run: string) {
  try {
    return decodeURIComponent(run);
  } catch {
    return run;
  }
}

function readPDF(buffer: Buffer) {
  if (!buffer.subarray(0, 1024).includes("%PDF-")) {
    throw new DocumentError(
      "This file does not contain a PDF. Try exporting it again.",
    );
  }
  return new Promise<string[]>((resolve, reject) => {
    const parser = new PDFParser();
    const timeout = setTimeout(() => {
      reject(
        new DocumentError(
          "This PDF took too long to read. Try a smaller file.",
        ),
      );
      parser.destroy();
    }, 18_000);

    parser.on("pdfParser_dataError", () => {
      clearTimeout(timeout);
      reject(
        new DocumentError(
          "Could not read this PDF. Check for damage or password protection.",
        ),
      );
    });
    parser.on("pdfParser_dataReady", ({ Pages }) => {
      clearTimeout(timeout);
      try {
        if (Pages.length > MAX_PAGES) {
          throw new DocumentError("Choose a PDF with 250 pages or fewer.");
        }
        // Keep the original positions, including pages with no selectable text.
        resolve(
          Pages.map((page) =>
            page.Texts.map((item, index, lines) => {
              // Preserve paragraph gaps and changes of type size. Join ordinary
              // wrapped lines so a sentence remains searchable across a line break.
              const before = lines[index - 1];
              const newBlock =
                before &&
                (Math.abs(item.y - before.y) > 2.5 ||
                  (item.y !== before.y &&
                    item.R[0]?.TS?.[1] !== before.R[0]?.TS?.[1]));
              return (
                (newBlock ? "\n" : " ") +
                item.R.map((run) => decode(run.T)).join("")
              );
            }).join(""),
          ),
        );
      } catch (error) {
        reject(error);
      }
    });
    try {
      parser.parseBuffer(buffer, 0);
    } catch (error) {
      clearTimeout(timeout);
      reject(error);
    }
  });
}

export async function extractPages(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const isPdf = /\.pdf$/i.test(file.name);
  let raw: string[];
  if (isPdf) {
    raw = await readPDF(bytes);
  } else {
    if (bytes.includes(0) || bytes.includes("%PDF-")) {
      throw new DocumentError(
        "Choose plain UTF-8 text or a PDF with a .pdf extension.",
      );
    }
    try {
      raw = [new TextDecoder("utf-8", { fatal: true }).decode(bytes)];
    } catch {
      throw new DocumentError("Save your text as UTF-8 and try again.");
    }
  }

  const pages = raw.map((page) =>
    page
      .replace(/[ \t]+/g, " ")
      .replace(/ *\n */g, "\n")
      .replace(/\r\n?/g, "\n")
      .trim(),
  );
  const size = pages.reduce((n, page) => n + page.length, 0);
  if (!size)
    throw new DocumentError(
      isPdf
        ? "No selectable text found. Run OCR on scanned pages and upload the searchable PDF."
        : "The file has no readable text.",
    );
  if (size > MAX_CHARS)
    throw new DocumentError(
      "Choose a shorter document with at most 300,000 characters.",
    );
  return pages;
}
