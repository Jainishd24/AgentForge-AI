import { test } from "node:test";
import assert from "node:assert/strict";
import { rankDocument } from "@/lib/document/ranking";
const measurements = [
  [14, 6],
  [85, 53],
  [960, 680],
  [18, 9],
  [640, 215],
  [24, 8],
  [36, 12],
  [420, 275],
  [48, 29],
  [32, 11],
  [15, 5],
  [26, 10],
  [780, 615],
  [320, 74],
  [95, 22],
  [810, 340],
  [1250, 875],
  [46, 17],
  [21, 7],
  [38, 13],
];
const file = {
  name: "experiment.pdf",
  pages: 20,
  chunks: measurements.map(([a, b], i) => ({
    page: i + 1,
    text:
      "Research report " +
      (i + 1) +
      "\nCase " +
      (i + 1) +
      "\nStrategy used on page " +
      (i + 1) +
      ".\nBefore " +
      a +
      " minutes\nAfter " +
      b +
      " minutes",
  })),
};
const query =
  "Analyze all 20 campus experiments and identify the five experiments with the highest percentage improvement. Calculate their individual percentage reductions, rank them in descending order, explain the strategies responsible for each improvement, and present the results in a table with original values, final values, percentage reductions, and corresponding page references. Finally, calculate the average percentage improvement of these five experiments.";
test("a ranked request wins over generic table selection and averages unrounded reductions", () => {
  const result = rankDocument(file, query)!;
  assert.deepEqual(
    result.sources.map((s) => s.page),
    [14, 15, 6, 7, 11],
  );
  assert.equal(result.audit?.average, "70.74%");
  assert.match(result.text, /Case 19 \(page 19\)/);
  assert.match(result.text, /Strategy used on page 14/);
  assert.equal(result.text.match(/^\| 3 \|/gm)?.length, 3);
  assert.equal(
    rankDocument(file, query + " Include all ties.")!.sources.length,
    6,
  );
});
test("filtering, ordering and selection are independent", () => {
  const pages = (q: string) =>
    rankDocument(file, q)!.sources.map((s) => s.page);
  assert.deepEqual(
    pages("Top 2 percentage reductions in ascending order"),
    [15, 14],
  );
  assert.deepEqual(
    pages("Bottom three experiments by percentage improvement"),
    [13, 3, 17],
  );
  assert.deepEqual(
    pages("Rank experiments by percentage reduction above 70%"),
    [14, 15],
  );
  assert.equal(
    rankDocument(file, "Show a summary table for every page"),
    undefined,
  );
  assert.equal(
    rankDocument(file, "How much did water consumption decrease?"),
    undefined,
  );
});
test("skip zero baselines and incompatible units, deduplicate chunks", () => {
  const f = {
    ...file,
    chunks: [
      file.chunks[0],
      file.chunks[0],
      { page: 2, text: "Before 0 minutes\nAfter 2 minutes" },
      { page: 3, text: "Before 20 kg\nAfter 10 minutes" },
    ],
  };
  const answer = rankDocument(f, "Rank all cases by percentage decrease")!;
  assert.deepEqual(
    answer.sources.map((s) => s.page),
    [1],
  );
  assert.match(answer.text, /pages 2, 3/);
});
test("at least is a threshold, not a request for the least improved", () => {
  const result = rankDocument(
    file,
    "Show experiments with at least 70% improvement",
  )!;
  assert.deepEqual(
    result.sources.map((s) => s.page),
    [14, 15],
  );
});
