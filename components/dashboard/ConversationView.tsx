"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  FileText,
  Paperclip,
  Search,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { ask, stop, useWorkspace } from "@/store/workspace";
import {
  MAX_QUESTION,
  SAMPLE_NAME,
  SAMPLE_QUESTION,
} from "@/lib/document/limits";
import type { Conversation } from "@/types/chat";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Wind } from "@/components/landing/Wind";
import Reply from "./Reply";

type Props = {
  chat: Conversation;
  browse: () => void;
  children: React.ReactNode;
};
export default function ConversationView({ chat, browse, children }: Props) {
  const { file, id, messages } = chat;
  const [draft, setDraft] = useState("");
  const [team, setTeam] = useState(false);
  const [search, setSearch] = useState(false);
  const [preview, setPreview] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const input = useRef<HTMLTextAreaElement>(null);
  const writing = messages.at(-1)?.status === "writing";
  const prompts = file?.sample
    ? [
        SAMPLE_QUESTION,
        "What caused downtime?",
        "What is the maintenance plan?",
      ]
    : ["Summarize the key points", "List the main takeaways as bullet points"];
  useEffect(() => {
    if (list.current && follow.current)
      list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);

  function submit(text: string) {
    if (writing || !text.trim()) return;
    setDraft("");
    follow.current = true;
    void ask(id, text, search, false, !!file && team);
    input.current?.focus();
  }
  return (
    <>
      {file && (
        <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5 text-sm sm:px-7">
          <FileText size={17} className="shrink-0 text-primary" />
          <button
            className="min-w-0 truncate font-medium hover:underline"
            title="View extracted text"
            onClick={() => setPreview(true)}
          >
            {file.name}
          </button>
          <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
            {/\.pdf$/i.test(file.name) &&
              file.pages + (file.pages === 1 ? " page · " : " pages · ")}
            {file.chunks.length}{" "}
            {file.chunks.length === 1 ? "passage" : "passages"}
          </span>
          <button
            className="ml-auto flex shrink-0 items-center gap-1.5 rounded-md px-1 py-1 text-xs font-bold text-primary hover:underline"
            onClick={() => setPreview(true)}
          >
            <BookOpen size={15} />
            Read text
          </button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Start a chat without this document"
            title="Start a new chat"
            onClick={() => useWorkspace.getState().start()}
          >
            <X />
          </Button>
          <Sheet open={preview} onOpenChange={setPreview}>
            <SheetContent className="data-[side=right]:w-[94vw] data-[side=right]:sm:max-w-lg">
              <div className="border-b p-5">
                <SheetTitle className="mr-5 wrap-anywhere">
                  {file.name}
                </SheetTitle>
                <SheetDescription className="mt-2">
                  Extracted text · Adjacent passages may overlap.
                </SheetDescription>
              </div>
              <div className="space-y-6 overflow-y-auto px-5 pb-6">
                {file.chunks.map((s, i) => (
                  <article key={i}>
                    <h3 className="mb-1 font-semibold text-primary">
                      {/\.pdf$/i.test(file.name)
                        ? "Page " + s.page + " · "
                        : ""}
                      Passage {i + 1}
                    </h3>
                    <p className="leading-6 whitespace-pre-wrap wrap-anywhere">
                      {s.text}
                    </p>
                  </article>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      )}
      <div
        className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-7"
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 90;
        }}
      >
        {messages.length === 0 ? (
          <div className="flex min-h-full items-center justify-center">
            {!file ? (
              children
            ) : (
              <div className="w-full max-w-[560px] py-6 text-center">
                {file.sample ? (
                  <a
                    href={"/" + SAMPLE_NAME}
                    target="_blank"
                    rel="noreferrer"
                    className="mx-auto mb-5 block w-48 overflow-hidden rounded-xl shadow-md"
                  >
                    <Wind />
                  </a>
                ) : (
                  <FileText size={42} className="mx-auto mb-4 text-primary" />
                )}
                <h2 className="font-[family-name:var(--serif)] text-4xl tracking-tight">
                  {file.sample ? "Wind farm review" : "Your document is ready"}
                </h2>
                {file.sample && (
                  <a
                    href={"/" + SAMPLE_NAME}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    View the 3-page sample PDF <ArrowUpRight size={14} />
                  </a>
                )}
                <p className="mt-4 text-sm text-muted-foreground">
                  Try a question or write your own.
                </p>
                <div className="mx-auto mt-4 flex max-w-[430px] flex-col gap-2">
                  {prompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => submit(q)}
                      className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-left text-sm font-medium hover:border-primary hover:text-primary"
                    >
                      {q}
                      <ArrowUpRight
                        size={17}
                        className="shrink-0 text-primary"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <section
            aria-label="Messages"
            className="mx-auto max-w-3xl space-y-6 py-7"
          >
            {messages.map((m, i) =>
              m.role === "user" ? (
                <div
                  className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-tr-sm bg-accent px-4 py-3 leading-6 whitespace-pre-wrap wrap-anywhere text-accent-foreground"
                  key={m.id}
                >
                  {m.text}
                </div>
              ) : (
                <Reply
                  key={m.id}
                  message={m}
                  file={file}
                  retry={
                    i === messages.length - 1
                      ? () => {
                          follow.current = true;
                          void ask(
                            id,
                            messages[i - 1].text,
                            false,
                            true,
                            m.team,
                          );
                        }
                      : undefined
                  }
                />
              ),
            )}
          </section>
        )}
      </div>
      <div className="w-full shrink-0 px-3 pt-2 pb-3 sm:px-6 sm:pb-5">
        <form
          className="mx-auto max-w-3xl rounded-2xl border bg-card p-3 shadow-[0_4px_20px_#14342c0b] focus-within:border-primary/60"
          onSubmit={(e) => {
            e.preventDefault();
            submit(draft);
          }}
        >
          <textarea
            ref={input}
            rows={2}
            placeholder={
              file
                ? search
                  ? "Search for words in this document…"
                  : "Ask about this document…"
                : "Ask a general question or attach a file…"
            }
            aria-label="Question"
            maxLength={MAX_QUESTION}
            className="block max-h-32 min-h-12 w-full resize-none px-1 text-base leading-6 outline-none! placeholder:text-muted-foreground"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                submit(draft);
              }
            }}
          />
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="icon-lg"
              variant="outline"
              disabled={writing}
              onClick={browse}
              title="Attach file in a new chat"
              aria-label="Attach file in a new chat"
            >
              <Paperclip />
            </Button>
            {file ? (
              <div className="flex rounded-lg bg-muted p-1">
                <Button
                  type="button"
                  variant={search || team ? "ghost" : "outline"}
                  size="sm"
                  aria-pressed={!search && !team}
                  onClick={() => {
                    setSearch(false);
                    setTeam(false);
                  }}
                >
                  <Sparkles className="hidden md:block" />
                  Ask AI
                </Button>
                <Button
                  type="button"
                  variant={team ? "outline" : "ghost"}
                  size="sm"
                  aria-pressed={team}
                  onClick={() => {
                    setTeam(true);
                    setSearch(false);
                  }}
                >
                  Agents
                </Button>
                <Button
                  type="button"
                  variant={search ? "outline" : "ghost"}
                  size="sm"
                  aria-pressed={search}
                  onClick={() => {
                    setSearch(true);
                    setTeam(false);
                  }}
                >
                  <Search className="hidden md:block" />
                  Search
                </Button>
              </div>
            ) : (
              <span className="ml-1 text-xs text-muted-foreground">
                General chat
              </span>
            )}
            <span className="ml-auto hidden text-xs text-muted-foreground sm:inline">
              {draft.length > 2000
                ? draft.length + " / " + MAX_QUESTION
                : "Shift + Enter for a new line"}
            </span>
            {writing ? (
              <Button
                type="button"
                className="ml-auto size-10 rounded-xl sm:ml-0"
                aria-label="Stop generating"
                onClick={() => stop(id)}
              >
                <Square fill="currentColor" />
              </Button>
            ) : (
              <Button
                type="submit"
                aria-label="Send question"
                disabled={!draft.trim()}
                className="ml-auto size-10 rounded-xl sm:ml-0"
              >
                <ArrowUp className="size-5" />
              </Button>
            )}
          </div>
        </form>
        <p className="mx-auto mt-2 text-center text-xs text-muted-foreground">
          {file && team
            ? "Three free AI calls select sources, draft and review. This can take longer."
            : file && search
              ? "Search runs in this tab without an AI request."
              : "AI can make mistakes. Check the sources before relying on an answer."}
        </p>
      </div>
    </>
  );
}
