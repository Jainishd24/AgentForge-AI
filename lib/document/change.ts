import type { Passage } from "@/types/chat";
import { terms } from "./retriever";

// Only use adjacent labelled measurements. Dates, page numbers and prose
// elsewhere in a passage must never become operands.
const row =
  /^(before|after)\s*:?\s+((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,4})?)\s+(litres?|liters?|ml|kg|g|km|m|kwh|gwh|mwh|watts?|hours?|minutes?|seconds?|days?|cups?|items?|sheets?|complaints?|missed bookings?|unused badges?)\s*$/i;
const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });
const value = (s: string) => Number(s.replaceAll(",", ""));
const unit = (s: string) =>
  s.toLowerCase().replace(/s$/, "").replace("liter", "litre");

export function measurementChange(question: string, sources: Passage[]) {
  if (
    !/\b(differen\w*|chang\w*|reduc\w*|decreas\w*|increas\w*|sav(?:e|ed|ing|ings)|drop\w*|fell|fall|rise|rose|declin\w*|less|improv\w*)\b/i.test(
      question,
    ) ||
    /\b(why|explain|compare|combined|total|each|which|annualize|average|across|per year|all|what caused|and what|and how)\b/i.test(
      question,
    )
  )
    return;
  const keys = terms(question).filter(
    (w) =>
      !/^(?:amount|percent\w*|calculate|change\w*|increas\w*|decreas\w*|differen\w*|reduc\w*|sav\w*|before|after|use|used|using|consumption|drop\w*|fell|fall|rise|rose|there|between|and|by|result|go|down|up|less|more)$/.test(
        w,
      ),
  );
  if (!keys.length) return;
  const matches = sources.flatMap(({ text }, index) => {
    const words = new Set(terms(text));
    if (!keys.every((k) => words.has(k))) return [];
    const pair = measurementPair(text);
    return pair ? [{ ...pair, source: index + 1 }] : [];
  });
  if (matches.length !== 1) return;
  const { from, to, units, source } = matches[0];
  if (Math.max(from, to) > 1e10) return;
  const delta = Math.abs(to - from);
  const rate = from ? Number(((100 * delta) / from).toFixed(2)) : undefined;
  const percentage =
    rate === undefined
      ? ""
      : rate === 0 && delta > 0
        ? " (under 0.01%)"
        : " (" + format.format(rate) + "%)";
  const direction = to < from ? "Decrease" : "Increase";
  const result =
    delta === 0
      ? "No change"
      : direction + " of " + format.format(delta) + " " + units + percentage;
  return (
    "**" +
    result +
    "** [" +
    source +
    "]\n\nBefore: " +
    format.format(from) +
    " " +
    units +
    "  \nAfter: " +
    format.format(to) +
    " " +
    units +
    (from === 0 ? "\n\nA percentage change is undefined from zero." : "")
  );
}

export function measurementPair(text: string) {
  const lines = text.split(/\n+/).map((l) => l.trim());
  const labels = lines.filter((l) => /^(before|after)\b/i.test(l));
  if (labels.length !== 2) return;
  const first = lines.indexOf(labels[0]);
  const a = row.exec(lines[first]),
    b = row.exec(lines[first + 1] ?? "");
  if (
    !a ||
    !b ||
    a[1].toLowerCase() !== "before" ||
    b[1].toLowerCase() !== "after" ||
    unit(a[3]) !== unit(b[3])
  )
    return;
  const from = value(a[2]),
    to = value(b[2]);
  if (Math.max(from, to) > 1e10) return;
  return { from, to, units: a[3], before: labels[0], after: labels[1] };
}
