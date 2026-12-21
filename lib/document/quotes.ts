import type { Passage, Quote } from "@/types/chat";
import { terms } from "./retriever";

// Keep quotes verbatim and numbered against the same evidence sent to the model.
// These strings are displayed as plain text, never interpreted as Markdown.
export function selectQuotes(sources: Passage[], question: string): Quote[] {
  const query = new Set(terms(question));
  const broad =
    /\b(summar\w*|overview|takeaways|highlights|main points|key points|tldr)\b/i.test(
      question,
    );
  const numeric =
    /\b(how much|how many|when|amount|price|percent\w*|cost|date)\b/i.test(
      question,
    );
  const seen = new Set<string>();
  const candidates = sources.flatMap(({ text }, index) => {
    const lines = text.split(/\n+|(?<=[.!?。！？।])\s+/u);
    return lines.flatMap((part) => {
      const sentence = part.trim();
      if (!sentence || seen.has(sentence)) return [];
      seen.add(sentence);
      const words = terms(sentence);
      const overlap = new Set(words.filter((w) => query.has(w))).size;
      const prose = /[.!?。！？।]["”']?$/u.test(sentence) && words.length >= 3;
      const score =
        overlap * 5 +
        (prose ? 3 : 0) +
        (numeric && /\p{N}/u.test(sentence) ? 2 : 0) +
        (sentence.length >= 25 && sentence.length <= 260 ? 1 : 0);
      return [{ sentence, source: index + 1, score, overlap }];
    });
  });
  candidates.sort((a, b) => b.score - a.score);
  const matched = candidates.filter((c) => c.overlap);
  const ranked = matched.length && !broad ? matched : candidates;
  const quotes: Quote[] = [];
  for (const { sentence, source } of ranked) {
    if (quotes.some((q) => q.source === source)) continue;
    // Limit unpunctuated blocks to a contiguous excerpt near a query term.
    let text = sentence;
    if (sentence.length > 340) {
      const hit = Array.from(sentence.matchAll(/[\p{L}\p{N}\p{M}]+/gu)).find(
        (m) => query.has(terms(m[0])[0]),
      );
      const start = Math.min(
        sentence.length - 310,
        Math.max(0, (hit?.index ?? 0) - 110),
      );
      const end = start + 310;
      const from = start ? sentence.lastIndexOf(" ", start) + 1 : 0;
      const to = sentence.indexOf(" ", end);
      const left = start - from < 30 ? from : start;
      const right = to >= 0 && to - end < 30 ? to : end;
      text =
        (left ? "…" : "") +
        sentence.slice(left, right) +
        (right < sentence.length ? "…" : "");
    }
    quotes.push({ source, text });
    if (quotes.length >= (broad ? 3 : 1)) break;
  }
  return quotes;
}
