import type { Passage, SourceFile } from "@/types/chat";
import { measurementPair } from "./change";
import { cell } from "./overview";
import { MAX_SOURCES } from "./limits";

const counts = "one two three four five six seven eight nine ten".split(" ");
const numberPattern = counts.join("|") + "|[0-9]+";
function intent(question: string) {
  const q = question.toLowerCase();
  const metric =
    /\b(improvement\w*|reduction\w*|decrease\w*|increase\w*|savings?|percent\w*|change\w*)\b|%/.test(
      q,
    );
  const order =
    /\b(rank\w*|sort\w*|top|bottom|highest|lowest|largest|smallest|best|worst|greatest|descending|ascending|biggest)\b/.test(
      q,
    );
  const aggregate =
    /\b(average|mean)\b/.test(q) &&
    /\b(all|every|across|experiments|pages)\b/.test(q);
  if (
    !metric ||
    (!order &&
      !aggregate &&
      !/\b(above|below|at least|at most|over|under|greater than|less than|more than)\s*\d/.test(
        q,
      ))
  )
    return;
  if (
    !/\b(experiments?|projects?|results?|items?|cases?|pages?|measurements?|rank\w*|sort\w*|top|bottom|all|each)\b/.test(
      q,
    )
  )
    return;
  const count =
    q.match(
      new RegExp(
        "\\b(?:top|bottom|highest|lowest|best|worst|first|last)\\s+(" +
          numberPattern +
          ")\\b",
      ),
    )?.[1] ??
    q
      .replace(/\ball\s+\d+\s+/g, "all ")
      .match(
        new RegExp(
          "\\b(" +
            numberPattern +
            ")\\s+(?:campus\\s+)?(?:experiments?|projects?|items?|pages?|results?|cases?|highest|lowest|best|worst)\\b",
          "g",
        ),
      )
      ?.at(-1)
      ?.split(" ")[0];
  const limit = count
    ? Number(count) || counts.indexOf(count) + 1
    : /\b(which|the) (?:experiment |project )?(?:had the )?(highest|lowest|best|worst|largest|smallest)\b/.test(
          q,
        ) && !q.includes("rank")
      ? 1
      : Infinity;
  const low = /\b(bottom|lowest|smallest|worst|least)\b/.test(
    q.replace(/at least/g, ""),
  );
  const high = /\b(top|highest|largest|best|greatest|biggest)\b/.test(q);
  const ascending = /\bascending\b|low to high/.test(q);
  const filter = q.match(
    /\b(at least|at most|above|over|below|under|more than|less than|greater than)\s*(\d+(?:\.\d+)?)\s*(?:%|percent)/,
  );
  return {
    limit,
    low: low || (!high && ascending),
    ascending: ascending || (low && !/descending/.test(q)),
    increase: /\bincreases?\b/.test(q),
    filter,
    strategies:
      /\b(strateg\w*|explain|how|methods?|measures?|actions?|reasons?)\b/.test(
        q,
      ),
    includeTies: /\b(includ(?:e|ing) (?:all )?ties|with ties)\b/.test(q),
  };
}
const fixed = (n: number) => n.toFixed(2) + "%";
function eligible(rate: number, filter: RegExpMatchArray | null) {
  if (!filter) return true;
  const n = Number(filter[2]);
  switch (filter[1]) {
    case "at least":
      return rate >= n;
    case "at most":
      return rate <= n;
    case "under":
    case "below":
    case "less than":
      return rate < n;
    default:
      return rate > n;
  }
}

export function rankDocument(file: SourceFile, question: string) {
  const plan = intent(question);
  if (!plan) return;
  const pdf = /\.pdf$/i.test(file.name);
  const groups = new Map<number, Passage[]>();
  file.chunks.forEach((c, i) => {
    const id = pdf ? c.page : i + 1;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(c);
  });
  const pages = Array.from(groups, ([id, chunks]) => ({ id, chunks }));
  const header = (s: string) => s.split("\n")[0].replace(/\d+/g, "#");
  const repeated =
    pages.length > 1 &&
    pages.every(
      (p) => header(p.chunks[0].text) === header(pages[0].chunks[0].text),
    );
  const unit = pdf ? "Page" : "Passage";
  const skipped: number[] = [];
  const rows = pages.flatMap(({ id, chunks }) => {
    const pairs = chunks.flatMap((source) => {
      const m = measurementPair(source.text);
      return m ? [{ ...m, source }] : [];
    });
    const pair = pairs[0];
    if (
      !pair ||
      !pair.from ||
      pairs.some((p) => p.before !== pair.before || p.after !== pair.after) ||
      chunks.some(
        (c) =>
          /^(before|after)\s*:?\s+\d/im.test(c.text) &&
          !measurementPair(c.text) &&
          !pair.source.text.includes(c.text.trim()),
      )
    ) {
      skipped.push(id);
      return [];
    }
    const start = chunks[0].text
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (repeated && start.length > 1 && !/^before\b/i.test(start[0]))
      start.shift();
    const title =
      start[0] &&
      !/^(before|after)\b/i.test(start[0]) &&
      start[0].length <= 90 &&
      !/[.!?]$/.test(start[0])
        ? start.shift()!
        : unit + " " + id;
    const strategy =
      start.find((l) => /[.!?]$/.test(l) && !/%/.test(l)) || "See source";
    // The measurement parser accepts up to four decimal places. Scale
    // before subtraction so equal decimal ratios receive equal ranks.
    const before = Math.round(pair.from * 10000);
    const after = Math.round(pair.to * 10000);
    const rate =
      ((plan.increase ? after - before : before - after) / before) * 100;
    // Keep the strategy tied to the same evidence as the measured values.
    return [
      {
        ...pair,
        id,
        title,
        strategy: pair.source.text.includes(strategy) ? strategy : "See source",
        rate,
      },
    ];
  });
  if (!rows.length)
    return {
      text: "I couldn't rank these results. I need a matching Before and After pair with the same unit and a nonzero starting value on each page.",
      sources: [] as Passage[],
    };
  const sorted = rows
    .filter((r) => eligible(r.rate, plan.filter))
    .sort((a, b) => (plan.low ? 1 : -1) * (a.rate - b.rate) || a.id - b.id);
  if (!sorted.length || !plan.limit)
    return {
      text: "No measurements match the requested filter.",
      sources: [] as Passage[],
    };
  const chosen = sorted.slice(0, plan.limit);
  const cutoff = chosen.at(-1)!.rate;
  const ties = sorted.slice(chosen.length).filter((r) => r.rate === cutoff);
  if (plan.includeTies) chosen.push(...ties);
  const mean = chosen.reduce((sum, r) => sum + r.rate, 0) / chosen.length;
  const metric = plan.increase ? "increase" : "reduction";
  const ranked = chosen.map((r) => ({
    ...r,
    rank: chosen.findIndex((x) => x.rate === r.rate) + 1,
  }));
  if (plan.low !== plan.ascending)
    ranked.sort((a, b) => b.rank - a.rank || a.id - b.id);
  const columns = [
    "Rank",
    "Experiment",
    "Before",
    "After",
    plan.increase ? "Increase" : "Reduction",
    ...(plan.strategies ? ["Strategy"] : []),
    unit,
  ];
  const line = (cells: string[]) => "| " + cells.join(" | ") + " |";
  const out = [
    "**Average " +
      metric +
      " across " +
      chosen.length +
      " selected " +
      (chosen.length === 1 ? "result" : "results") +
      ": " +
      fixed(mean) +
      "**",
    "",
    "Evaluated " +
      rows.length +
      " of " +
      groups.size +
      " readable " +
      unit.toLowerCase() +
      "s. Percentages use the original values. The average uses unrounded percentages.",
    "",
    line(columns),
    line(columns.map(() => "---")),
    ...ranked.map((r, i) =>
      line([
        String(r.rank),
        cell(r.title),
        cell(r.before.replace(/^before\s*:?\s*/i, "")),
        cell(r.after.replace(/^after\s*:?\s*/i, "")),
        fixed(r.rate),
        ...(plan.strategies ? [cell(r.strategy)] : []),
        r.id + " [" + (i + 1) + "]",
      ]),
    ),
  ];
  if (ties.length && !plan.includeTies)
    out.push(
      "",
      "**Tie at the cutoff.** " +
        ties
          .map(
            (t) => cell(t.title) + " (" + unit.toLowerCase() + " " + t.id + ")",
          )
          .join(", ") +
        " also achieved " +
        fixed(cutoff) +
        ". Earlier " +
        unit.toLowerCase() +
        "s were selected first to keep exactly " +
        chosen.length +
        " results.",
    );
  if (skipped.length)
    out.push(
      "",
      "Excluded missing, ambiguous or incompatible measurements and zero baselines on " +
        unit.toLowerCase() +
        "s " +
        skipped.join(", ") +
        ".",
    );
  const sources = ranked.map((r) => r.source);
  const audit =
    sources.length <= MAX_SOURCES
      ? {
          metric,
          rates: ranked.map((r) => fixed(r.rate)),
          average: fixed(mean),
        }
      : undefined;
  return { text: out.join("\n"), sources, audit };
}
