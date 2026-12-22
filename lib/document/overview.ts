import type { SourceFile } from "@/types/chat";

export function wantsOverview(question: string) {
  const summary =
    /\b(summar\w*|overview|highlights|key points|main takeaways)\b/i.test(
      question,
    );
  const table = /\b(table|tabular|tabulate|spreadsheet)\b/i.test(question);
  const whole =
    /\b(complete|whole|entire|full|all|every|each|page by page)\b/i.test(
      question,
    );
  const document = /\b(document|pdf|file|report|pages?|text)\b/i.test(question);
  return (
    (table &&
      (summary || (whole && document)) &&
      (whole ||
        document ||
        /summarize (it |this )?in |summary table|tabular summary/i.test(
          question,
        ))) ||
    (whole && document && summary && !/\btable\b/i.test(question))
  );
}

// Escape untrusted text before placing it in Markdown table cells.
export function cell(value: string) {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\|`*_<>[\]~&]/g, (ch) => "&#" + ch.charCodeAt(0) + ";");
}
function brief(value: string) {
  return value.length > 300
    ? value.slice(0, 297).replace(/\s+\S*$/, "") + "…"
    : value;
}
export function overview(file: SourceFile) {
  const pdf = /\.pdf$/i.test(file.name);
  const groups = new Map<number, string[]>();
  file.chunks.forEach(({ page, text }, i) => {
    const key = pdf ? page : i + 1;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(text);
  });
  const pages = Array.from(groups, ([id, parts]) => ({
    id,
    lines: parts
      .join("\n")
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean),
  }));
  const header = (s: string) => s.replace(/\d+/g, "#");
  const repeated =
    pages.length > 1 &&
    pages.every(
      (p) =>
        p.lines.length > 1 && header(p.lines[0]) === header(pages[0].lines[0]),
    );
  const rows = pages.map(({ id, lines }) => {
    const body = repeated ? lines.slice(1) : lines;
    const title =
      body.length > 1 && body[0].length < 90 && !/[.!?]$/.test(body[0])
        ? body[0]
        : "";
    const sentences = body
      .slice(title ? 1 : 0)
      .flatMap((line) => line.split(/(?<=[.!?])\s+/))
      .filter((line) => line.length > 15 && /[.!?]$/.test(line));
    const before = body.find((l) => /^before\s*:?\s+\d/i.test(l));
    const after = body.find((l) => /^after\s*:?\s+\d/i.test(l));
    const result = sentences.find((s) => /\d[\d.]*%/.test(s));
    const detail =
      before && after
        ? [before, after, result].filter(Boolean).join(" · ")
        : sentences.slice(1, 3).join(" ");
    const lead =
      sentences[0] ||
      body
        .slice(title ? 1 : 0)
        .slice(0, 3)
        .join(" ");
    return (
      "| " +
      id +
      " | " +
      cell([title, brief(lead)].filter(Boolean).join(" — ")) +
      " | " +
      cell(brief(detail || "—")) +
      " |"
    );
  });
  const unit = pdf ? "Page" : "Passage";
  return [
    rows.length +
      " readable " +
      unit.toLowerCase() +
      (rows.length === 1 ? "" : "s") +
      " · Selected text from your document",
    "",
    "| " + unit + " | Summary | Supporting details |",
    "| --- | --- | --- |",
    ...rows,
  ].join("\n");
}
