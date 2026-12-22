import { test } from "node:test";
import assert from "node:assert/strict";
import { measurementChange } from "@/lib/document/change";
const q =
  "How much did weekly freshwater use in the rooftop greenhouse decrease?";
function source(before: string, after: string) {
  return {
    page: 17,
    text:
      "Rooftop greenhouse\nWeekly freshwater use\nBefore " +
      before +
      "\nAfter " +
      after,
  };
}
test("find the matching measurement and preserve its citation", () => {
  const result = measurementChange(q, [
    { page: 1, text: "Library queues\nBefore 14 minutes\nAfter 6 minutes" },
    source("1,250 litres", "875 litres"),
  ]);
  assert.match(result!, /375 litres \(30%\).*\[2\]/);
});
test("zero baselines, identical measurements and decimal inputs", () => {
  const run = (a: string, b: string) =>
    measurementChange(q, [source(a + " litres", b + " litres")])!;
  assert.match(run("0", "5"), /undefined from zero/);
  assert.match(run("2.5", "2.5"), /No change/);
  assert.match(run("1.5", "2.25"), /0.75 litres \(50%\)/);
});
test("skip conflicting units, multiple pairs and unrelated or complex requests", () => {
  const one = source("10 litres", "5 litres");
  assert.equal(measurementChange(q, [source("12 kg", "6 litres")]), undefined);
  assert.equal(
    measurementChange(q, [one, source("20 litres", "18 litres")]),
    undefined,
  );
  assert.equal(
    measurementChange("How much did cooling decrease?", [one]),
    undefined,
  );
  assert.equal(
    measurementChange("Why did greenhouse freshwater use decrease?", [one]),
    undefined,
  );
  assert.equal(
    measurementChange(q, [
      { page: 1, text: one.text + "\nBefore 3 kg\nAfter 4 kg" },
    ]),
    undefined,
  );
});

test("a baseline question does not trigger subtraction", () => {
  assert.equal(
    measurementChange("How much freshwater did the greenhouse use before?", [
      source("12 litres", "8 litres"),
    ]),
    undefined,
  );
});
