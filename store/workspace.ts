import { create } from "zustand";
import type { Conversation, Message, SourceFile } from "@/types/chat";
import { FALLBACK, MAX_QUESTION, SAMPLE_NAME } from "@/lib/document/limits";
import { selectQuotes } from "@/lib/document/quotes";
import { rankDocument } from "@/lib/document/ranking";
import { overview, wantsOverview } from "@/lib/document/overview";
import { measurementChange } from "@/lib/document/change";
import { retrieve } from "@/lib/document/retriever";
import { ChatError, readAnswer } from "@/lib/stream";

const KEY = "agentforge.workspace.v1";
const empty = (id: string): Conversation => ({
  id,
  title: "New chat",
  messages: [],
});

type State = {
  chats: Conversation[];
  active: string;
  ready: boolean;
  storageWarning: boolean;
  restore: () => void;
  open: (id: string) => void;
  start: (file?: SourceFile) => void;
  remove: (id: string) => void;
  update: (id: string, change: (chat: Conversation) => Conversation) => void;
};

const pending = new Map<string, AbortController>();
export function stop(id: string) {
  pending.get(id)?.abort();
}

export const useWorkspace = create<State>((set, get) => ({
  chats: [empty("first")],
  active: "first",
  ready: false,
  storageWarning: false,
  restore() {
    if (get().ready) return;
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const { chats, active } = JSON.parse(raw) as Pick<
          State,
          "chats" | "active"
        >;
        if (chats.some((c) => c.id === active)) {
          for (const chat of chats) {
            for (const [index, message] of chat.messages.entries()) {
              const previous = chat.messages[index - 1];
              if (message.audit === "checking") message.audit = "unconfirmed";
              if (message.status === "writing") {
                if (message.audit) {
                  message.status = "calculated";
                  continue;
                }
                message.status = message.quotes?.length ? "quoted" : "stopped";
                if (message.status === "quoted") message.text = "";
              }
              if (
                message.status === "quoted" &&
                message.sources &&
                previous?.role === "user"
              ) {
                const result = measurementChange(
                  previous.text,
                  message.sources,
                );
                if (result)
                  Object.assign(message, {
                    status: "calculated",
                    team: false,
                    quotes: undefined,
                    text: result,
                    note: undefined,
                  });
              }
              // Restore earlier interrupted answers without re-sending user data.
              if (
                message.status === "extract" &&
                message.note &&
                message.sources?.length &&
                previous?.role === "user"
              ) {
                message.quotes = selectQuotes(message.sources, previous.text);
                message.status = "quoted";
                delete message.note;
              }
            }
          }
          set({ chats, active, ready: true });
          return;
        }
      }
      set({ ready: true });
    } catch {
      set({ ready: true, storageWarning: true });
    }
  },
  open(id) {
    if (get().chats.some((chat) => chat.id === id)) set({ active: id });
  },
  start(file) {
    const { chats, active } = get();
    const blank = chats.find(
      (chat) =>
        !chat.file && !chat.messages.length && chat.title === "New chat",
    );
    if (blank && !file) return set({ active: blank.id });
    const id = crypto.randomUUID();
    const next = empty(id);
    if (file) {
      next.file = file;
      next.title = file.sample
        ? "Wind farm review"
        : file.name.replace(/\.[^.]+$/, "") || "Document";
    }
    set({
      chats: [
        next,
        ...chats.filter((chat) => chat.id !== blank?.id || chat.id !== active),
      ],
      active: id,
    });
  },
  remove(id) {
    stop(id);
    const chats = get().chats.filter((chat) => chat.id !== id);
    if (!chats.length) chats.push(empty(crypto.randomUUID()));
    set({ chats, active: get().active === id ? chats[0].id : get().active });
  },
  update(id, change) {
    set({
      chats: get().chats.map((chat) => (chat.id === id ? change(chat) : chat)),
    });
  },
}));

// Tab-scoped storage avoids leaving a persistent document library on a shared device.
if (typeof window !== "undefined") {
  useWorkspace.subscribe(({ chats, active, ready, storageWarning }, before) => {
    if (
      !ready ||
      (before.ready && chats === before.chats && active === before.active)
    )
      return;
    if (
      chats.length === before.chats.length &&
      active === before.active &&
      chats.some(
        (c, i) =>
          c !== before.chats[i] &&
          c.messages.length === before.chats[i]?.messages.length &&
          c.messages.at(-1)?.status === "writing",
      )
    )
      return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ chats, active }));
      if (storageWarning) useWorkspace.setState({ storageWarning: false });
    } catch {
      try {
        sessionStorage.removeItem(KEY);
      } catch {
        /* browser storage is disabled */
      }
      if (!storageWarning) useWorkspace.setState({ storageWarning: true });
    }
  });
}

export async function upload(file?: File) {
  let input = file;
  if (!input) {
    const result = await fetch("/" + SAMPLE_NAME);
    if (!result.ok)
      throw new ChatError("Could not load the sample PDF. Try again.");
    input = new File([await result.blob()], SAMPLE_NAME, {
      type: "application/pdf",
    });
  }
  const body = new FormData();
  body.append("file", input);
  const response = await fetch("/api/upload", { method: "POST", body });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.chunks?.length)
    throw new ChatError(
      data?.error || "Could not process this file. Please try again.",
    );
  useWorkspace.getState().start({ ...data, sample: !file });
}

export async function ask(
  id: string,
  value: string,
  searchOnly = false,
  retry = false,
  team = false,
) {
  const { chats, update } = useWorkspace.getState();
  const chat = chats.find((c) => c.id === id);
  const question = value.trim();
  if (!chat || !question || question.length > MAX_QUESTION || pending.has(id))
    return;
  const earlier = retry ? chat.messages.slice(0, -2) : chat.messages;
  const user: Message = {
    id: crypto.randomUUID(),
    role: "user",
    text: question,
  };
  const ranking =
    chat.file && !searchOnly ? rankDocument(chat.file, question) : undefined;
  const table =
    chat.file && !ranking && !searchOnly && wantsOverview(question)
      ? overview(chat.file)
      : undefined;
  const sources = ranking
    ? ranking.sources
    : chat.file && !table
      ? retrieve(chat.file.chunks, question, earlier.at(-2)?.text)
      : undefined;
  const answer: Message = {
    id: crypto.randomUUID(),
    role: "assistant",
    text: ranking?.text ?? "",
    audit: ranking?.audit && team ? "checking" : undefined,
    team: !ranking && team && !!sources?.length,
    sources,
    quotes:
      !ranking && sources?.length && !searchOnly
        ? selectQuotes(sources, question)
        : undefined,
    status: "writing",
  };
  const request = new AbortController();
  pending.set(id, request);
  update(id, (current) => ({
    ...current,
    title: current.title === "New chat" ? question.slice(0, 54) : current.title,
    messages: [...earlier, user, answer],
  }));
  const patch = (change: Partial<Message>) =>
    update(id, (current) => ({
      ...current,
      messages: current.messages.map((m) =>
        m.id === answer.id ? { ...m, ...change } : m,
      ),
    }));

  // Also bound browser waits when a connection stalls outside the API route.
  const deadline = AbortSignal.timeout(sources && !team ? 32_000 : 55_000);
  try {
    if (ranking) {
      if (!ranking.audit || !team)
        return patch({
          status: ranking.sources.length ? "calculated" : "no-match",
        });
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: question,
          sources,
          team: true,
          audit: ranking.audit,
        }),
        signal: AbortSignal.any([request.signal, deadline]),
      });
      const verdict = await readAnswer(response, () => {});
      return patch({
        status: "calculated",
        audit: verdict === "confirmed" ? "confirmed" : "unconfirmed",
      });
    }
    if (table) return patch({ text: table, status: "overview" });
    if (sources && !sources.length)
      return patch({ text: FALLBACK, status: "no-match" });
    if (sources && searchOnly) return patch({ status: "extract" });
    const calculation = sources && measurementChange(question, sources);
    if (calculation)
      return patch({
        text: calculation,
        status: "calculated",
        team: false,
        quotes: undefined,
      });
    const history = earlier
      .filter((m) => !m.status && (!sources || m.role === "user"))
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.text.slice(0, MAX_QUESTION) }));
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: question,
        history,
        sources,
        team: team || undefined,
      }),
      signal: AbortSignal.any([request.signal, deadline]),
    });
    await readAnswer(
      response,
      (text) => {
        patch({ text });
      },
      (stage) => patch({ stage }),
    );
    patch({ status: undefined, quotes: undefined });
  } catch (error) {
    if (ranking) return patch({ status: "calculated", audit: "unconfirmed" });
    if (request.signal.aborted)
      return patch({ status: "stopped", quotes: undefined });
    if (answer.quotes?.length) return patch({ text: "", status: "quoted" });
    const note = deadline.aborted
      ? "The model took too long. Please retry."
      : error instanceof ChatError
        ? error.message
        : "Connection lost. Please try again.";
    patch({ status: "error", note });
  } finally {
    pending.delete(id);
  }
}
