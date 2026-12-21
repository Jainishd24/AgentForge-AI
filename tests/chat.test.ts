import { test } from "node:test";
import { strict as assert } from "node:assert";
import { POST } from "@/app/api/chat/route";
import { buildMessages, chatSchema } from "@/lib/ai/openrouter";
import { readAnswer } from "@/lib/stream";
import { guard } from "@/lib/api";

const source = { page: 4, text: "Capacity increased to 50 GWh." };
const question = { message: "What is the capacity?", sources: [source] };
function request(body: unknown) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("reject empty questions, system roles and excess source passages", async () => {
  for (const value of [
    { message: " " },
    { ...question, history: [{ role: "system", content: "test" }] },
    { ...question, sources: Array(6).fill(source) },
    { ...question, sources: [] },
  ]) {
    assert.equal((await POST(request(value))).status, 400);
  }
});

test("only a server-authored system message and the current evidence are used for document chat", () => {
  const messages = buildMessages(
    chatSchema.parse({
      ...question,
      history: [
        { role: "user", content: "previous question" },
        { role: "assistant", content: "previous answer" },
      ],
    }),
  );
  assert.equal(messages[0].role, "system");
  assert.match(String(messages[1].content), /previous question/);
  assert.doesNotMatch(JSON.stringify(messages), /previous answer/);
  assert.match(String(messages[1].content), /50 GWh/);
});

test("missing server configuration gives a clear response without making a provider call", async () => {
  const before = process.env.OPENROUTER_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  try {
    assert.equal((await POST(request(question))).status, 503);
  } finally {
    if (before) process.env.OPENROUTER_API_KEY = before;
  }
});

test("OpenRouter-compatible SSE through the SDK, route and client decoder", async (t) => {
  const oldKey = process.env.OPENROUTER_API_KEY,
    oldModel = process.env.OPENROUTER_MODEL;
  process.env.OPENROUTER_API_KEY = "test-only-placeholder";
  process.env.OPENROUTER_MODEL = "example/model";
  t.after(() => {
    if (oldKey) process.env.OPENROUTER_API_KEY = oldKey;
    else delete process.env.OPENROUTER_API_KEY;
    if (oldModel) process.env.OPENROUTER_MODEL = oldModel;
    else delete process.env.OPENROUTER_MODEL;
  });
  const fake = t.mock.method(
    globalThis,
    "fetch",
    async (url: string, init: RequestInit) => {
      assert.equal(
        String(url),
        "https://openrouter.ai/api/v1/chat/completions",
      );
      const payload = JSON.parse(String(init.body));
      assert.equal(payload.model, "example/model");
      assert.equal(payload.stream, true);
      assert.match(payload.messages[1].content, /50 GWh/);
      const parts = ["50 GWh", " [1]"].map(
        (content) =>
          "data: " +
          JSON.stringify({ choices: [{ index: 0, delta: { content } }] }) +
          "\n\n",
      );
      return new Response(parts.join("") + "data: [DONE]\n\n", {
        headers: { "Content-Type": "text/event-stream" },
      });
    },
  );
  const result = await POST(request(question));
  assert.equal(result.status, 200);
  const ticks: string[] = [];
  await readAnswer(result, (text) => ticks.push(text));
  assert.deepEqual(ticks, ["50 GWh", "50 GWh [1]"]);
  assert.equal(fake.mock.calls.length, 1);
});

test("split UTF-8, interrupted streams and error events", async () => {
  const bytes = new TextEncoder().encode('{"token":"₹✨"}\n{"done":true}\n');
  const stream = new ReadableStream({
    start(controller) {
      for (const b of bytes) controller.enqueue(Uint8Array.of(b));
      controller.close();
    },
  });
  assert.equal(await readAnswer(new Response(stream), () => {}), "₹✨");
  await assert.rejects(
    readAnswer(new Response('{"token":"x"}\n'), () => {}),
    /connection closed/,
  );
  await assert.rejects(
    readAnswer(new Response('{"error":"Please retry"}\n'), () => {}),
    /Please retry/,
  );
});

test("request limits reject excess traffic, oversized and cross-site requests", () => {
  const req = new Request("http://test/limited");
  assert.equal(guard(req, 1, 100), undefined);
  assert.equal(guard(req, 1, 100)?.status, 429);
  assert.equal(
    guard(
      new Request("http://test/upload", {
        headers: { "content-length": "200" },
      }),
      1,
      100,
    )?.status,
    413,
  );
  assert.equal(
    guard(
      new Request("http://test/upload", {
        headers: { "sec-fetch-site": "cross-site" },
      }),
      1,
      100,
    )?.status,
    403,
  );
});

test("the body limit also applies when Content-Length is missing", async () => {
  const large = request({ message: "z".repeat(97_000) });
  assert.equal(large.headers.has("content-length"), false);
  assert.equal((await POST(large)).status, 413);
});

test("a provider error is classified without logging request text, keys or the raw error", async (t) => {
  const fake = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        JSON.stringify({ error: { message: "private provider echo" } }),
        { status: 429, headers: { "content-type": "application/json" } },
      ),
  );
  const logs = t.mock.method(console, "warn", () => {});
  const oldKey = process.env.OPENROUTER_API_KEY,
    oldModel = process.env.OPENROUTER_MODEL;
  process.env.OPENROUTER_API_KEY = "test-only-placeholder";
  process.env.OPENROUTER_MODEL = "test/model";
  try {
    const result = await POST(request(question));
    assert.equal(fake.mock.calls.length, 1);
    assert.equal(result.status, 429);
    const output =
      JSON.stringify(logs.mock.calls.map((call) => call.arguments)) +
      (await result.text());
    assert.match(output, /rate_limit/);
    assert.doesNotMatch(
      output,
      /private provider echo|test-only-placeholder|50 GWh/,
    );
  } finally {
    if (oldKey) process.env.OPENROUTER_API_KEY = oldKey;
    else delete process.env.OPENROUTER_API_KEY;
    if (oldModel) process.env.OPENROUTER_MODEL = oldModel;
    else delete process.env.OPENROUTER_MODEL;
  }
});
