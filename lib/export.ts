import type { Conversation, Passage } from "@/types/chat";

export function sourceLabel(fileName: string, source: Passage, index: number) {
  return /\.pdf$/i.test(fileName)
    ? "Page " + source.page
    : "Passage " + (index + 1);
}

export function transcript(chat: Conversation) {
  const lines = ["# " + chat.title, ""];
  if (chat.file) lines.push("Document: " + chat.file.name, "");
  for (const message of chat.messages) {
    lines.push(
      "## " +
        (message.role === "user"
          ? "You"
          : message.status === "calculated"
            ? "Calculated from your document"
            : message.status === "overview"
              ? "Document overview"
              : message.status === "quoted"
                ? "From your document"
                : message.status === "extract"
                  ? "Matching passages"
                  : "AgentForge AI"),
      "",
    );
    if (message.status === "quoted")
      for (const quote of message.quotes ?? [])
        lines.push(quote.text + " [" + quote.source + "]", "");
    if (message.text) lines.push(message.text, "");
    if (message.audit)
      lines.push(
        message.audit === "confirmed"
          ? "Reviewer confirmed selected percentages and average."
          : "Local calculation only. No reviewer confirmation.",
        "",
      );
    if (message.status === "stopped") lines.push("(Stopped)", "");
    if (message.note) lines.push(message.note, "");
    message.sources?.forEach((source, i) => {
      lines.push(
        "[" + (i + 1) + "] " + sourceLabel(chat.file?.name ?? "", source, i),
        "",
        source.text,
        "",
      );
    });
  }
  return lines.join("\n");
}

export function exportChat(chat: Conversation) {
  const blob = new Blob([transcript(chat)], {
    type: "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download =
    "AgentForge-" +
    chat.title.replace(/[^\p{L}\p{N}-]+/gu, "-").slice(0, 48) +
    ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
