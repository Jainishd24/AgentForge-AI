import { boundedBody, guard, privateHeaders, problem } from "@/lib/api";
import { fileProblem, MAX_FILE } from "@/lib/document/limits";
import { DocumentError, extractPages } from "@/lib/document/extract";
import { splitDocument } from "@/lib/document/splitter";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rejected = guard(request, 12, MAX_FILE + 16_384);
  if (rejected) return rejected;
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    return problem("Expected a document upload.", 415);
  }
  const body = await boundedBody(request, MAX_FILE + 16_384);
  if (!body.ok) return body;
  const data = await body.formData().catch(() => null);
  const file = data?.get("file");
  if (!(file instanceof File) || data?.getAll("file").length !== 1) {
    return problem("Choose one file.", 400);
  }
  const reason = fileProblem(file);
  if (reason) return problem(reason, file.size > MAX_FILE ? 413 : 400);
  try {
    const pages = await extractPages(file);
    const chunks = await splitDocument(pages);
    return Response.json(
      { name: file.name, pages: pages.length, chunks },
      { headers: privateHeaders },
    );
  } catch (error) {
    return problem(
      error instanceof DocumentError
        ? error.message
        : "Could not read this document. Try another file.",
      422,
    );
  }
}
