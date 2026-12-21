import { test } from "node:test";
import { strict as assert } from "node:assert";
import { wantsOverview, overview } from "@/lib/document/overview";

test("full document table uses every readable page once", () => {
  assert.ok(
    wantsOverview(
      "create a table which consists the complete summary of the document I have given",
    ),
  );
  assert.ok(wantsOverview("Summarize all 20 experiments in a table"));
  assert.ok(!wantsOverview("What is the maintenance plan?"));
  assert.ok(!wantsOverview("Summarize the greenhouse in a table"));
  const chunks = Array.from({ length: 20 }, (_, i) => ({
    page: i + 1,
    text:
      "Case studies " +
      (i + 1) +
      "\nExperiment | " +
      (i + 1) +
      "\nThe class measured energy usage.\nBefore 50 watts\nAfter 40 watts\nConsumption fell by 20%.",
  }));
  const result = overview({
    name: "file.pdf",
    pages: 20,
    chunks: [...chunks, chunks[19]],
  });
  assert.equal(result.match(/^\| \d+ \|/gm)?.length, 20);
  assert.match(result, /Before 50 watts · After 40 watts/);
  assert.match(result, /Experiment &#124; 17/);
});
