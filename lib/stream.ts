export class ChatError extends Error {}

export async function readAnswer(
  response: Response,
  update: (text: string) => void,
  progress?: (stage: string) => void,
) {
  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new ChatError(
      json?.error || "AI is temporarily unavailable. Please retry.",
    );
  }
  if (!response.body) throw new ChatError("No reply received. Please retry.");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let partial = "",
    text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done)
        throw new ChatError(
          "The connection closed before the reply was complete.",
        );
      partial += value;
      const lines = partial.split("\n");
      partial = lines.pop()!;
      for (const line of lines) {
        const event = JSON.parse(line);
        if (typeof event.stage === "string") progress?.(event.stage);
        if (event.error) throw new ChatError(event.error);
        if (event.done && text.trim()) return text;
        if (typeof event.token === "string") {
          text += event.token;
          update(text);
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
