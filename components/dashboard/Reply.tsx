import { useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, RotateCw, ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Mark } from "@/components/common/Brand";
import { sourceLabel } from "@/lib/export";
import type { Message, SourceFile } from "@/types/chat";

export default function Reply({
  message,
  file,
  retry,
}: {
  message: Message;
  file?: SourceFile;
  retry?: () => void;
}) {
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const { status, text, sources = [], note } = message;
  const extract = status === "extract";
  const writing = status === "writing";
  const quoting =
    (status === "quoted" || (writing && !text.trim())) &&
    !!message.quotes?.length;
  function showSource(index: number) {
    const item = document.getElementById(
      message.id + "-" + index,
    ) as HTMLDetailsElement | null;
    if (!item) return;
    item.open = true;
    item.querySelector("summary")?.focus();
    item.scrollIntoView({ block: "nearest" });
  }
  const content = sources.length
    ? text.replace(/\[(\d+)\](?!\()/g, (_, num) =>
        sources[Number(num) - 1]
          ? "[" + num + "](#source-" + num + ")"
          : "[unverified reference]",
      )
    : text;

  async function copyReply() {
    try {
      await navigator.clipboard.writeText(
        text || sources.map((s) => s.text).join("\n\n"),
      );
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
    setTimeout(() => setCopy("idle"), 2000);
  }

  return (
    <article className="text-[15px] leading-7">
      <div className="mb-2 flex items-center gap-2 text-sm font-bold">
        {extract || quoting ? <Search size={18} /> : <Mark size={25} />}
        {status === "calculated" || message.audit
          ? "Calculated from your document"
          : status === "overview"
            ? "Document overview"
            : quoting
              ? "From your document"
              : extract
                ? "Matching passages"
                : "AgentForge AI"}
        {!writing && (text || extract || quoting) && (
          <Button
            className="ml-auto"
            variant="ghost"
            size="sm"
            aria-label="Copy reply"
            onClick={copyReply}
          >
            {copy === "copied" ? <Check /> : <Copy />}
            {copy === "copied"
              ? "Copied"
              : copy === "failed"
                ? "Copy failed"
                : "Copy"}
          </Button>
        )}
      </div>
      {message.audit && (
        <p role="status" className="mb-2 text-xs text-muted-foreground">
          {message.audit === "checking"
            ? "Reviewer is checking the selected figures…"
            : message.audit === "confirmed"
              ? "Reviewer confirmed the selected percentages and average."
              : "Local calculation only. The reviewer did not confirm these figures."}
        </p>
      )}
      {message.team && (
        <p className="mb-2 text-xs font-medium text-primary" aria-live="polite">
          {writing
            ? message.stage || "Starting agents…"
            : quoting
              ? "Showing source evidence · No reviewed answer available"
              : !status
                ? "Agents · Draft reviewed against sources"
                : null}
        </p>
      )}
      {note && (
        <p
          className="my-2 rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-950"
          role="status"
        >
          {note} {extract ? "Showing original text instead." : ""}
        </p>
      )}
      {quoting && (
        <div className="space-y-2">
          {message.quotes?.map((q) => (
            <p key={q.source} className="wrap-anywhere">
              {q.text}{" "}
              <button
                type="button"
                aria-label={"Show source " + q.source}
                className="rounded bg-accent px-1.5 text-xs font-bold text-primary"
                onClick={() => showSource(q.source)}
              >
                [{q.source}]
              </button>
            </p>
          ))}
          <p className="text-xs text-muted-foreground" role="status">
            {writing
              ? "Preparing an AI answer…"
              : "Quoted directly from the document"}
          </p>
        </div>
      )}
      {writing && !text && !quoting && (
        <p className="animate-pulse text-muted-foreground" role="status">
          Waiting for the model…
        </p>
      )}
      <div
        className="answer wrap-anywhere"
        data-ranking={status === "calculated" || !!message.audit}
      >
        <Markdown
          skipHtml
          remarkPlugins={[remarkGfm]}
          disallowedElements={["img", "input"]}
          components={{
            a: ({ href, children }) => {
              const index = Number(href?.match(/^#source-(\d+)$/)?.[1]);
              if (!index || !sources[index - 1]) return <span>{children}</span>;
              return (
                <button
                  className="rounded bg-accent px-1.5 text-xs font-bold text-primary"
                  onClick={() => showSource(index)}
                  aria-label={"Show source " + index}
                >
                  [{index}]
                </button>
              );
            },
          }}
        >
          {content}
        </Markdown>
      </div>
      {status === "stopped" && (
        <p className="text-sm text-muted-foreground">Generation stopped.</p>
      )}
      {sources.length > 0 && file && (!writing || quoting || message.audit) && (
        <div className="mt-3 space-y-2">
          {!extract && !quoting && (
            <p className="text-xs font-semibold text-muted-foreground">
              Retrieved passages · Check the original wording
            </p>
          )}
          {sources.map((source, i) => (
            <details
              key={i}
              id={message.id + "-" + (i + 1)}
              open={extract && i === 0}
              className="group rounded-xl border bg-card"
            >
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-semibold text-primary">
                <span className="rounded-md bg-accent px-2 py-1 text-xs">
                  {i + 1}
                </span>
                {sourceLabel(file.name, source, i)}
                <span className="min-w-0 flex-1 truncate text-xs font-normal text-muted-foreground">
                  {file.name}
                </span>
                <ChevronDown size={16} className="group-open:rotate-180" />
              </summary>
              <blockquote className="border-t px-4 py-3 text-sm leading-6 whitespace-pre-wrap wrap-anywhere">
                {source.text}
              </blockquote>
            </details>
          ))}
        </div>
      )}
      {retry &&
        status !== "calculated" &&
        status !== "overview" &&
        !writing &&
        status !== "no-match" && (
          <Button
            className="mt-2 text-muted-foreground"
            variant="ghost"
            size="sm"
            onClick={retry}
          >
            <RotateCw />
            {status === "quoted"
              ? "Retry AI answer"
              : extract
                ? "Ask AI"
                : status
                  ? "Retry"
                  : "Regenerate"}
          </Button>
        )}
    </article>
  );
}
