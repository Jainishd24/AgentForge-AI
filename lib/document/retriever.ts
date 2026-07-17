export function retrieveRelevantContext(
  chunks: string[],
  question: string,
  limit = 4
) {
  const stopWords = new Set([
    "who",
    "what",
    "where",
    "when",
    "why",
    "how",
    "the",
    "are",
    "is",
    "was",
    "were",
    "and",
    "for",
    "with",
    "does",
    "did",
  ]);

  const keywords = question
    .toLowerCase()
    .split(/\W+/)
    .filter(
      (word) =>
        word.length > 2 &&
        !stopWords.has(word)
    );

  const scoredChunks = chunks.map((chunk, index) => {
    const lower = chunk.toLowerCase();

    let score = 0;

    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        score++;
      }
    }

    const bonus = Math.max(0, 5 - index);

    return {
      chunk,
      score: score + bonus,
    };
  });

  scoredChunks.sort((a, b) => b.score - a.score);

  return scoredChunks
    .slice(0, limit)
    .map((item) => item.chunk)
    .join("\n\n");
}