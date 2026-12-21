export const privateHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export function problem(error: string, status: number) {
  return Response.json({ error }, { status, headers: privateHeaders });
}

// A per-instance guard for bursts. Use a shared limit at the edge for account-wide quotas.
const windows = new Map<string, { count: number; until: number }>();

export function guard(request: Request, limit: number, bytes: number) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return problem("Open the workspace to make this request.", 403);
  }
  if (Number(request.headers.get("content-length")) > bytes) {
    return problem("This request is too large.", 413);
  }
  const ip = process.env.VERCEL
    ? request.headers.get("x-forwarded-for")?.split(",")[0]
    : "local";
  const key = new URL(request.url).pathname + ":" + ip;
  const now = Date.now();
  if (windows.size >= 2000) {
    for (const [id, record] of windows)
      if (record.until <= now) windows.delete(id);
    if (windows.size >= 2000 && !windows.has(key))
      return problem("Please retry in a minute.", 429);
  }
  const entry = windows.get(key);
  if (!entry || entry.until <= now) {
    windows.set(key, { count: 1, until: now + 60_000 });
  } else if (++entry.count > limit) {
    return problem("Too many requests. Try again in a minute.", 429);
  }
}

// Also enforce the limit for chunked requests without a Content-Length header.
export async function boundedBody(request: Request, bytes: number) {
  if (!request.body) return problem("A request body is required.", 400);
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > bytes) {
        await reader.cancel().catch(() => undefined);
        return problem("This request is too large.", 413);
      }
      parts.push(value);
    }
    return new Response(Buffer.concat(parts), {
      headers: { "content-type": request.headers.get("content-type") || "" },
    });
  } catch {
    return problem("Upload interrupted. Try again.", 400);
  } finally {
    reader.releaseLock();
  }
}
