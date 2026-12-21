import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { POST } from "@/app/api/upload/route";
import { splitDocument } from "@/lib/document/splitter";
import { retrieve } from "@/lib/document/retriever";
import {
  CHUNK_SIZE,
  MAX_FILE,
  SAMPLE_NAME,
  SAMPLE_QUESTION,
  fileProblem,
} from "@/lib/document/limits";
import { transcript } from "@/lib/export";
import type { SourceFile } from "@/types/chat";

async function send(file: File) {
  const data = new FormData();
  data.append("file", file);
  return POST(
    new Request("http://localhost/api/upload", { method: "POST", body: data }),
  );
}

test("real sample upload preserves page numbers and retrieves only the relevant evidence", async () => {
  const bytes = await readFile("public/" + SAMPLE_NAME);
  const result = await send(
    new File([new Uint8Array(bytes)], SAMPLE_NAME, { type: "application/pdf" }),
  );
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("cache-control"), "no-store");
  const file = (await result.json()) as SourceFile;
  assert.equal(file.pages, 3);
  assert.equal("text" in file, false);
  const answer = retrieve(file.chunks, SAMPLE_QUESTION);
  assert.deepEqual(
    answer.map((hit) => hit.page),
    [2],
  );
  assert.match(answer[0].text, /18%/);
  assert.equal(retrieve(file.chunks, "What caused downtime?")[0].page, 3);
  assert.equal(
    retrieve(file.chunks, "What is the maintenance plan?")[0].page,
    3,
  );
});

test("the splitter respects blank pages, chunk size and page boundaries", async () => {
  const passages = await splitDocument([
    "one",
    "",
    "long example ".repeat(300),
  ]);
  assert.equal(passages[0].text, "one");
  assert.ok(passages.length > 3);
  assert.ok(
    passages.slice(1).every((p) => p.page === 3 && p.text.length <= CHUNK_SIZE),
  );
});

test("an exact term on the final page outranks unrelated opening pages", () => {
  const pages = Array.from({ length: 18 }, (_, i) => ({
    page: i + 1,
    text: "Initial discussion " + i,
  }));
  pages.push({ page: 19, text: "The budget was ₹4500 for solar panels." });
  assert.deepEqual(
    retrieve(pages, "What was the budget?").map((p) => p.page),
    [19],
  );
  assert.deepEqual(retrieve(pages, "volcanoes"), []);
  assert.equal(
    retrieve(pages, "What about it?", "What was the budget?")[0].page,
    19,
  );
  const summary = retrieve(pages, "Summarize the key points");
  assert.deepEqual(
    summary.map((p) => p.page),
    [1, 6, 10, 15, 19],
  );
});

test("retrieval supports Unicode and short terms without matching substrings", () => {
  const pages = [
    { page: 1, text: "The rain in Spain" },
    { page: 2, text: "AI and ML लागत 42" },
  ];
  for (const query of ["AI", "लागत", "42"])
    assert.equal(retrieve(pages, query)[0].page, 2);
  assert.deepEqual(retrieve([pages[0]], "AI"), []);
});

test("file validation rejects renamed, empty, oversized and unsupported data", async () => {
  assert.equal((await send(new File(["hello"], "not-a.pdf"))).status, 422);
  assert.equal((await send(new File(["hello"], "bad.exe"))).status, 400);
  assert.equal((await send(new File(["   "], "empty.md"))).status, 422);
  assert.ok(fileProblem({ name: "big.pdf", size: MAX_FILE + 1 }));
  for (const ext of ["txt", "md"]) {
    const result = await send(new File(["Café ₹90"], "note." + ext));
    assert.equal((await result.json()).chunks[0].text, "Café ₹90");
  }
});

test("export includes only the selected messages and referenced passages", () => {
  const body = transcript({
    title: "Notes",
    id: "1",
    file: { name: "a.pdf", pages: 4, chunks: [{ page: 1, text: "unrelated" }] },
    messages: [
      {
        id: "2",
        role: "assistant",
        text: "Reply",
        sources: [{ page: 4, text: "verified" }],
      },
    ],
  });
  assert.match(body, /Page 4/);
  assert.match(body, /verified/);
  assert.doesNotMatch(body, /unrelated/);
});

test("plain language summary requests cover the beginning and end of the document", () => {
  const pages = [
    { text: "Title", page: 1 },
    { text: "Conclusion", page: 2 },
  ];
  for (const question of [
    "What is this document about?",
    "Give me a short overview",
    "Summarize this PDF in 5 bullet points",
    "List the main takeaways as bullet points",
  ])
    assert.deepEqual(retrieve(pages, question), pages);
});
