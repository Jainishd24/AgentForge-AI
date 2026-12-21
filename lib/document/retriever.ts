import type { Passage } from "@/types/chat";
import { MAX_SOURCES } from "./limits";

const filler = new Set(
  "a an the is are was were who when why which how much many where what do does did of and or to on at by my for it its this that those these i me in from with as can could will would you please about tell give show explain find list file pdf document report text according uploaded summarize summary overview main key points takeaways short brief concise bullet bullets highlight highlights important into most your tldr".split(
    " ",
  ),
);

export function terms(text: string) {
  return (
    text
      .normalize("NFKC")
      .toLowerCase()
      .match(/[\p{L}\p{N}\p{M}]+/gu) ?? []
  )
    .filter((word) => !filler.has(word))
    .map((word) => (word.length > 4 ? word.replace(/(?<!s)s$/, "") : word));
}

function spread(chunks: Passage[]) {
  const n = Math.min(chunks.length, MAX_SOURCES);
  return Array.from(
    { length: n },
    (_, index) =>
      chunks[Math.round((index * (chunks.length - 1)) / Math.max(1, n - 1))],
  );
}

// Rank on the device. PDF text outside these passages never goes to /api/chat.
export function retrieve(
  chunks: Passage[],
  question: string,
  previous = "",
): Passage[] {
  if (!chunks.length) return [];
  const query = new Set(terms(question));
  const summary =
    /\b(summar\w*|overview|(?:key|main) (?:points|takeaways)|highlights|tldr)\b/i.test(
      question,
    );
  if (summary && [...query].every((term) => /^\d+$/.test(term)))
    return spread(chunks);
  if (
    !query.size &&
    /\b(about|cover|contains?)\b/i.test(question) &&
    /\b(document|pdf|report|file|text)\b/i.test(question)
  )
    return spread(chunks);
  const followUp =
    /\b(it|that|they|this|those|them|their|its|more|why)\b/i.test(question);
  const prior = new Set(followUp ? terms(previous) : []);
  const search = new Set([...query, ...prior]);
  if (!search.size) return [];

  const frequencies = new Map<string, number>();
  const seen = new Set<string>();
  const docs = chunks.flatMap((chunk) => {
    if (seen.has(chunk.text)) return [];
    seen.add(chunk.text);
    const words = terms(chunk.text);
    const counts = new Map<string, number>();
    for (const word of words) {
      if (search.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    for (const term of counts.keys())
      frequencies.set(term, (frequencies.get(term) ?? 0) + 1);
    return [{ chunk, counts, length: words.length }];
  });

  const average =
    docs.reduce((sum, item) => sum + item.length, 0) / docs.length || 1;
  // BM25, k1 = 1.2, b = 0.75. Previous-question terms help resolve pronouns.
  const ranked = docs
    .map(({ chunk, counts, length }) => {
      let score = 0;
      for (const [term, count] of counts) {
        const df = frequencies.get(term)!;
        const idf = Math.log(1 + (docs.length - df + 0.5) / (df + 0.5));
        const weight = query.has(term) ? 1 : 0.35;
        score +=
          (weight * idf * (count * 2.2)) /
          (count + 1.2 * (0.25 + (0.75 * length) / average));
      }
      return { chunk, score };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score);

  return ranked
    .filter((hit) => hit.score >= ranked[0].score * 0.18)
    .slice(0, MAX_SOURCES)
    .map((hit) => hit.chunk);
}
