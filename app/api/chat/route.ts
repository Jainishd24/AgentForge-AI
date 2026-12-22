import { boundedBody, guard, privateHeaders, problem } from "@/lib/api";
import {
  recordFailure,
  chatSchema,
  requestCompletion,
} from "@/lib/ai/openrouter";

import { teamResponse } from "@/lib/ai/team";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const rejected = guard(request, 24, 96_000);
  if (rejected) return rejected;
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return problem("Expected JSON.", 415);
  }
  const body = await boundedBody(request, 96_000);
  if (!body.ok) return body;
  const parsed = chatSchema.safeParse(await body.json().catch(() => null));
  if (!parsed.success)
    return problem("Check the question length and attached sources.", 400);

  const abort = new AbortController();
  const signal = AbortSignal.any([
    abort.signal,
    request.signal,
    AbortSignal.timeout(50_000),
  ]);
  if (parsed.data.team) return teamResponse(parsed.data, signal, abort);
  try {
    const upstream = await requestCompletion(parsed.data, signal);
    if (!upstream) {
      console.warn("agentforge.chat", { category: "missing_configuration" });
      return problem(
        "AI is not configured. You can still search a document.",
        503,
      );
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (value: object) =>
          controller.enqueue(encoder.encode(JSON.stringify(value) + "\n"));
        let received = false;
        try {
          for await (const chunk of upstream) {
            if (
              "error" in chunk ||
              String(chunk.choices[0]?.finish_reason) === "error"
            )
              throw new Error();
            const token = chunk.choices[0]?.delta?.content;
            if (token) {
              received = true;
              send({ token });
            }
            if (chunk.choices[0]?.finish_reason === "length") {
              send({
                error:
                  "The response reached its length limit. Ask a narrower question.",
              });
              return;
            }
          }
          if (signal.aborted || !received) throw new Error();
          send({ done: true });
        } catch (error) {
          if (!signal.aborted) recordFailure(error);
          if (!abort.signal.aborted)
            send({ error: "The AI response was interrupted. Try again." });
        } finally {
          if (!abort.signal.aborted) controller.close();
        }
      },
      cancel() {
        abort.abort();
      },
    });
    return new Response(stream, {
      headers: {
        ...privateHeaders,
        "Content-Type": "application/x-ndjson; charset=utf-8",
      },
    });
  } catch (error) {
    const limited = recordFailure(error) === 429;
    return problem(
      limited
        ? "AI requests are temporarily limited. Please try again later."
        : "Could not reach the AI model. Please try again.",
      limited ? 429 : 502,
    );
  }
}
