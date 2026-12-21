"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  ArrowUpRight,
  BookOpen,
  Download,
  FileText,
  LoaderCircle,
  MessageSquare,
  PanelLeft,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useWorkspace, upload } from "@/store/workspace";
import { fileProblem, MAX_FILE, SAMPLE_NAME } from "@/lib/document/limits";
import { ChatError } from "@/lib/stream";
import { exportChat } from "@/lib/export";
import { Brand, repo } from "@/components/common/Brand";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import ConversationView from "./ConversationView";

function History({ close }: { close: () => void }) {
  const { chats, active, start, open, update, remove } = useWorkspace();
  const [filter, setFilter] = useState("");
  const [edit, setEdit] = useState<{
    id: string;
    title: string;
    deleting: boolean;
  }>();
  const results = chats.filter((item) =>
    item.title.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar px-4 py-5">
      <div className="px-2">
        <Brand />
      </div>
      <Button
        className="mt-8 h-11 w-full rounded-xl"
        onClick={() => {
          start();
          setFilter("");
          close();
        }}
      >
        <Plus />
        New chat
      </Button>
      <label className="mt-4 flex items-center gap-2 rounded-lg border bg-card px-3 text-muted-foreground">
        <Search size={16} />
        <input
          className="min-w-0 flex-1 py-2.5 text-sm"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search chats"
          aria-label="Search chats"
        />
      </label>
      <p className="mt-7 mb-3 px-2 text-[11px] font-bold tracking-[.13em] text-muted-foreground uppercase">
        Chats in this tab
      </p>
      <nav
        aria-label="Chat history"
        className="min-h-0 flex-1 space-y-1 overflow-y-auto"
      >
        {results.map((item) => (
          <div
            key={item.id}
            className={
              "flex items-center gap-0.5 rounded-xl p-1 pr-1.5 " +
              (item.id === active
                ? "bg-accent text-accent-foreground"
                : "hover:bg-card/70")
            }
          >
            <button
              type="button"
              onClick={() => {
                open(item.id);
                close();
              }}
              aria-current={item.id === active ? "page" : undefined}
              title={item.title}
              className="flex min-w-0 flex-1 items-center gap-2 p-2 text-left text-sm font-medium"
            >
              {item.file ? (
                <FileText className="shrink-0" size={15} />
              ) : (
                <MessageSquare size={15} className="shrink-0" />
              )}
              <span className="truncate">{item.title}</span>
            </button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={"Rename " + item.title}
              title="Rename chat"
              onClick={() => setEdit({ ...item, deleting: false })}
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={"Delete " + item.title}
              title="Delete chat"
              onClick={() => setEdit({ ...item, deleting: true })}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ))}
        {!results.length && (
          <p className="px-2 text-sm text-muted-foreground">
            No matching chats.
          </p>
        )}
      </nav>
      <div className="space-y-3 border-t px-2 pt-4 text-xs leading-5 text-muted-foreground">
        <p>Chats are saved for this tab. Export a copy before you close it.</p>
        <a
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground hover:underline"
          target="_blank"
          rel="noreferrer"
          href={repo}
        >
          View on GitHub <ArrowUpRight size={14} />
        </a>
      </div>
      <Dialog
        open={!!edit}
        onOpenChange={(open) => {
          if (!open) setEdit(undefined);
        }}
      >
        <DialogContent>
          {edit && (
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (edit.deleting) remove(edit.id);
                else if (edit.title.trim())
                  update(edit.id, (c) => ({ ...c, title: edit.title.trim() }));
                setEdit(undefined);
              }}
            >
              <DialogTitle>
                {edit.deleting ? "Delete chat?" : "Rename chat"}
              </DialogTitle>
              {edit.deleting ? (
                <DialogDescription className="wrap-anywhere">
                  This removes “{edit.title}” and its document from this tab.
                  This cannot be undone.
                </DialogDescription>
              ) : (
                <input
                  aria-label="Chat title"
                  className="w-full rounded-lg border px-3 py-2"
                  value={edit.title}
                  maxLength={90}
                  onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                />
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEdit(undefined)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!edit.deleting && !edit.title.trim()}
                  variant={edit.deleting ? "destructive" : "default"}
                >
                  {edit.deleting ? "Delete" : "Save"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function Workspace() {
  const { restore, chats, active, ready, storageWarning } = useWorkspace();
  const [drawer, setDrawer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const uploading = useRef(false);
  const chat = chats.find((c) => c.id === active)!;

  const addFile = useCallback(async (file?: File) => {
    if (uploading.current) return;
    const reason = file && fileProblem(file);
    setError(reason ?? "");
    if (reason) return;
    uploading.current = true;
    setBusy(true);
    try {
      await upload(file);
    } catch (err) {
      setError(
        err instanceof ChatError
          ? err.message
          : "Upload failed. Check your connection and try again.",
      );
    } finally {
      uploading.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    restore();
    if (new URLSearchParams(window.location.search).get("sample") === "wind") {
      window.history.replaceState(null, "", "/dashboard");
      const state = useWorkspace.getState();
      const sample = state.chats.find((c) => c.file?.sample);
      if (sample) state.open(sample.id);
      else queueMicrotask(() => void addFile());
    }
  }, [restore, addFile]);

  const { getRootProps, getInputProps, open, isDragActive } = useDropzone({
    accept: {
      "application/pdf": [".pdf"],
      "text/plain": [".txt"],
      "text/markdown": [".md"],
    },
    multiple: false,
    maxSize: MAX_FILE,
    disabled: busy || !ready,
    noClick: true,
    noKeyboard: true,
    onDrop: (files, rejected) => {
      if (rejected.length || files.length !== 1) {
        setError(
          (rejected[0] && fileProblem(rejected[0].file)) ||
            "Choose one PDF, TXT or Markdown file.",
        );
        return;
      }
      void addFile(files[0]);
    },
  });
  return (
    <div className="flex h-dvh min-h-0 overflow-hidden">
      <aside className="hidden w-[278px] shrink-0 border-r md:block">
        <History close={() => {}} />
      </aside>
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent
          side="left"
          className="data-[side=left]:w-[min(90vw,310px)] gap-0"
        >
          <SheetTitle className="sr-only">Chat history</SheetTitle>
          <History close={() => setDrawer(false)} />
        </SheetContent>
      </Sheet>
      <main
        className="relative flex min-w-0 flex-1 flex-col"
        {...getRootProps({ role: "main" })}
      >
        <input {...getInputProps({ "aria-label": "Upload document" })} />
        <header className="flex h-[68px] shrink-0 items-center gap-2 border-b px-3 sm:px-6">
          <Button
            variant="ghost"
            size="icon-lg"
            className="md:hidden"
            aria-label="Open chat history"
            onClick={() => setDrawer(true)}
          >
            <PanelLeft />
          </Button>
          <h1 className="min-w-0 flex-1 truncate font-semibold tracking-tight">
            {chat.title}
          </h1>
          {chat.file?.sample && (
            <a
              className="hidden items-center gap-1 text-sm font-semibold text-primary hover:underline lg:flex"
              href={"/" + SAMPLE_NAME}
              target="_blank"
              rel="noreferrer"
            >
              Open PDF
              <ArrowUpRight size={14} />
            </a>
          )}
          <ThemeToggle />
          <Button
            variant="outline"
            aria-label="Export chat"
            title="Export chat"
            className="h-9 bg-card"
            disabled={
              !chat.messages.length ||
              chat.messages.at(-1)?.status === "writing"
            }
            onClick={() => exportChat(chat)}
          >
            <Download />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </header>
        {storageWarning && (
          <div
            role="alert"
            className="bg-amber-100 p-2 text-center text-xs text-amber-950"
          >
            Browser storage is full or unavailable. Export before refreshing.
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-center gap-3 bg-rose-100 px-4 py-2 text-sm text-rose-950"
          >
            {error}
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => setError("")}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {isDragActive && (
          <div className="pointer-events-none absolute inset-3 z-10 grid place-items-center rounded-xl border-2 border-dashed border-primary bg-accent/95 font-semibold">
            Drop a document to start a chat
          </div>
        )}
        {!ready || busy ? (
          <div role="status" className="m-auto flex items-center gap-2 p-4">
            <LoaderCircle className="animate-spin" size={20} />
            {busy ? "Reading document…" : "Opening workspace…"}
          </div>
        ) : (
          <ConversationView key={chat.id} chat={chat} browse={open}>
            <div className="mx-auto w-full max-w-[590px] py-6 text-center">
              <p className="eyebrow justify-center">AgentForge AI</p>
              <h2 className="my-4 font-[family-name:var(--serif)] text-[clamp(2rem,4vw,3rem)] leading-tight tracking-[-.045em]">
                What are you reading?
              </h2>
              <button
                type="button"
                onClick={open}
                className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-primary/35 bg-card px-4 py-8 shadow-sm hover:bg-accent/40"
              >
                <span className="mb-2 rounded-2xl bg-accent p-3 text-primary">
                  <UploadCloud size={28} />
                </span>
                <span className="text-base font-semibold">
                  <span className="text-primary">Choose a document</span> or
                  drop it here
                </span>
                <span className="text-sm text-muted-foreground">
                  PDF, TXT or Markdown · Up to 4 MB
                </span>
              </button>
              <Button
                variant="ghost"
                className="mt-4 h-10 text-primary"
                onClick={() => void addFile()}
              >
                <BookOpen />
                Try a sample PDF
              </Button>
              <p className="mx-auto mt-3 max-w-[410px] text-xs leading-5 text-muted-foreground">
                Files go to the server for text extraction. AI questions and
                selected passages go to OpenRouter, which may select a free
                backup model. Avoid sensitive files.
              </p>
            </div>
          </ConversationView>
        )}
      </main>
    </div>
  );
}
