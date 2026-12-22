import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { POST } from "@/app/api/chat/route";
import { readAnswer } from "@/lib/stream";
const input = {
  team: true,
  message: "How many seats?",
  sources: [
    { page: 1, text: "Unrelated content." },
    { page: 2, text: "The hall has 80 seats." },
  ],
};
const plan = '{"task":"fact","sources":[2]}';
async function simulate(
  t: TestContext,
  answers: string[],
  truncate = false,
  payload: unknown = input,
) {
  const calls: string[] = [];
  for (const key of [
    "OPENROUTER_API_KEY",
    "OPENROUTER_MODEL",
    "OPENROUTER_DISABLE_FALLBACK",
  ]) {
    const prior = process.env[key];
    t.after(() => {
      if (prior === undefined) delete process.env[key];
      else process.env[key] = prior;
    });
    process.env[key] = "placeholder";
  }
  t.mock.method(console, "warn", () => {});
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, opts: RequestInit) => {
      const req = JSON.parse(String(opts.body));
      assert.equal(req.model, "openrouter/free");
      calls.push(req.messages[1].content);
      assert.equal(req.stream, false);
      return Response.json({
        choices: [
          {
            message: { role: "assistant", content: answers.shift() },
            finish_reason: truncate && calls.length === 2 ? "length" : "stop",
          },
        ],
      });
    },
  );
  const result = await POST(
    new Request("https://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    }),
  );
  const stages: string[] = [],
    shown: string[] = [];
  const reply = readAnswer(
    result,
    (x) => shown.push(x),
    (s) => stages.push(s),
  );
  return { calls, reply, stages, shown };
}
test("agents pass only selected evidence to the writer and reviewer", async (t) => {
  const r = await simulate(t, [plan, "80 seats [2]", "PASS"]);
  assert.equal(await r.reply, "80 seats [2]");
  assert.equal(r.stages.length, 3);
  assert.match(r.calls[0], /Unrelated/);
  assert.doesNotMatch(r.calls[1], /Unrelated/);
  assert.equal(JSON.parse(r.calls[2]).draft, "80 seats [2]");
});
for (const [name, answers] of Object.entries({
  rejected: [plan, "90 seats [2]", "REJECT"],
  badCitation: [plan, "80 seats [1]"],
  badPlan: ['{"task":"fact","sources":[9]}'],
})) {
  test(name + " never exposes an unchecked draft", async (t) => {
    const r = await simulate(t, [...answers]);
    await assert.rejects(r.reply, /incomplete/);
    assert.deepEqual(r.shown, []);
    assert.equal(r.calls.length, answers.length);
  });
}
test("accept a structured verdict and normalise source labels", async (t) => {
  const r = await simulate(t, [
    plan,
    "80 seats [Source 2]",
    '{"verdict":"PASS"}',
  ]);
  assert.equal(await r.reply, "80 seats [2]");
});
test("a mixed verdict fails closed", async (t) => {
  const r = await simulate(t, [
    plan,
    "80 seats [2]",
    '{"verdict":"PASS","warning":"unsupported"}',
  ]);
  await assert.rejects(r.reply, /incomplete/);
  assert.deepEqual(r.shown, []);
});

test("a truncated writer response is withheld even with a valid citation", async (t) => {
  const r = await simulate(t, [plan, "80 seats [2]"], true);
  await assert.rejects(r.reply, /incomplete/);
  assert.deepEqual(r.shown, []);
  assert.equal(r.calls.length, 2);
});
test("ranked arithmetic goes straight to independent review and rejects a negative verdict", async (t) => {
  const request = {
    ...input,
    sources: [{ page: 7, text: "Before 100 kg\nAfter 30 kg" }],
    audit: { metric: "reduction", rates: ["70.00%"], average: "70.00%" },
  };
  const r = await simulate(t, ['{"verdict":"REJECT"}'], false, request);
  await assert.rejects(r.reply, /incomplete/);
  assert.equal(r.calls.length, 1);
  assert.match(r.calls[0], /70.00%/);
  assert.deepEqual(r.shown, []);
});
