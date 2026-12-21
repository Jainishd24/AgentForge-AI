import { test, type TestContext } from "node:test";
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
        JSON.stringify({
          error: {
            message:
              "Rate limit exceeded: free-models-per-day. private provider echo",
          },
        }),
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
    assert.match(output, /daily/);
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

function useTestModel(t: TestContext) {
  const vars = [
    "OPENROUTER_API_KEY",
    "OPENROUTER_MODEL",
    "OPENROUTER_DISABLE_FALLBACK",
  ];
  for (const name of vars) {
    const previous = process.env[name];
    t.after(() => {
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    });
  }
  process.env.OPENROUTER_API_KEY = "test-placeholder";
  process.env.OPENROUTER_MODEL = "demo/primary";
  delete process.env.OPENROUTER_DISABLE_FALLBACK;
}

test("retry a rejected provider once with identical evidence through the free model", async (t) => {
  const log = t.mock.method(console, "info", () => {});
  useTestModel(t);
  const requests: { model: string; messages: unknown; stream: boolean }[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, init: RequestInit) => {
      requests.push(JSON.parse(String(init.body)));
      if (requests.length === 1)
        return Response.json(
          { error: { message: "Provider returned error", code: 400 } },
          { status: 400 },
        );
      return new Response(
        'data: {"choices":[{"index":0,"delta":{"content":"50 GWh [1]"}}]}\n\ndata: [DONE]\n\n',
        { headers: { "Content-Type": "text/event-stream" } },
      );
    },
  );
  const result = await POST(request(question));
  assert.equal(result.status, 200);
  assert.equal(await readAnswer(result, () => {}), "50 GWh [1]");
  assert.deepEqual(
    requests.map((r) => r.model),
    ["demo/primary", "openrouter/free"],
  );
  assert.deepEqual(requests[0].messages, requests[1].messages);
  assert.equal(requests[1].stream, true);
  assert.deepEqual(
    log.mock.calls.map((call) => call.arguments),
    [["agentforge.chat", { category: "using_free_fallback" }]],
  );
});

test("do not replay invalid input, account restrictions, disabled fallback or a partial stream", async (t) => {
  useTestModel(t);
  t.mock.method(console, "warn", () => {});
  let status = 400;
  const fake = t.mock.method(globalThis, "fetch", async () => {
    if (status === 200)
      return new Response(
        'data: {"choices":[{"index":0,"delta":{"content":"partial"}}]}\n\ndata: {"error":{"message":"Provider returned error","code":400}}\n\n',
        { headers: { "Content-Type": "text/event-stream" } },
      );
    return Response.json(
      {
        error: {
          message:
            status === 400 ? "Invalid request" : "Provider returned error",
        },
      },
      { status },
    );
  });
  for (status of [400, 401, 402, 403, 429]) {
    const before = fake.mock.calls.length;
    assert.equal((await POST(request(question))).ok, false);
    assert.equal(fake.mock.calls.length, before + 1);
  }
  status = 200;
  const partial = await POST(request(question));
  await assert.rejects(
    readAnswer(partial, () => {}),
    /interrupted/,
  );
  assert.equal(fake.mock.calls.length, 6);
  status = 503;
  process.env.OPENROUTER_DISABLE_FALLBACK = "1";
  assert.equal((await POST(request(question))).status, 502);
  assert.equal(fake.mock.calls.length, 7);
  delete process.env.OPENROUTER_DISABLE_FALLBACK;
  process.env.OPENROUTER_MODEL = "openrouter/free";
  assert.equal((await POST(request(question))).status, 502);
  assert.equal(fake.mock.calls.length, 8);
});

test("stop after one backup attempt even when both models are unavailable", async (t) => {
  useTestModel(t);
  t.mock.method(console, "info", () => {});
  t.mock.method(console, "warn", () => {});
  const fake = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: { message: "Unavailable" } }, { status: 503 }),
  );
  assert.equal((await POST(request(question))).status, 502);
  assert.equal(fake.mock.calls.length, 2);
});

test("cancelling the original request prevents a backup attempt", async (t) => {
  useTestModel(t);
  t.mock.method(console, "warn", () => {});
  const abort = new AbortController();
  const fake = t.mock.method(globalThis, "fetch", async () => {
    abort.abort();
    return Response.json(
      { error: { message: "Provider returned error" } },
      { status: 400 },
    );
  });
  const req = new Request(request(question), { signal: abort.signal });
  assert.equal((await POST(req)).ok, false);
  assert.equal(fake.mock.calls.length, 1);
});

test("empty model stream switches once before any answer appears", async (t) => {
  useTestModel(t);
  t.mock.method(console, "info", () => {});
  let calls = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        (++calls === 1
          ? 'data: {"choices":[{"delta":{"role":"assistant"}}]}\n\n'
          : 'data: {"choices":[{"delta":{"content":"50 GWh"}}]}\n\n') +
          "data: [DONE]\n\n",
        { headers: { "Content-Type": "text/event-stream" } },
      ),
  );
  assert.equal(
    await readAnswer(await POST(request(question)), () => {}),
    "50 GWh",
  );
  assert.equal(calls, 2);
});
