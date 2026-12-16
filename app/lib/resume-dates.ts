export type DateFinding = {
  text: string;
  context: string;
  kind: "reversed" | "future-start" | "future-end";
};

const months: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};
const monthPattern = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const datePattern = "(?:" + monthPattern + "\\.?\\s+)?(?:19|20)\\d{2}";
const rangePattern = new RegExp("\\b(" + datePattern + ")\\s*(?:[–—-]|\\bto\\b)\\s*((?:(?:Expected|Anticipated)\\s+)?" + datePattern + "|Present|Current|Now)\\b", "gi");

function bounds(value: string): { first: number; last: number } | null {
  const year = Number(value.match(/\d{4}/)?.[0]);
  if (!year) return null;
  const normalized = value.replace(/^(?:Expected|Anticipated)\s+/i, "");
  const monthName = normalized.match(/^[a-z]+/i)?.[0].slice(0, 3).toLowerCase();
  const month = monthName === undefined ? undefined : months[monthName];
  if (monthName && month === undefined) return null;
  return month === undefined
    ? { first: Date.UTC(year, 0, 1), last: Date.UTC(year, 11, 31) }
    : { first: Date.UTC(year, month, 1), last: Date.UTC(year, month + 1, 0) };
}

// Future dates can describe expected graduation or planned projects.
export function findDateRanges(text: string, now = new Date()): DateFinding[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const findings: DateFinding[] = [];
  for (const match of text.matchAll(rangePattern)) {
    const start = bounds(match[1]);
    const end = bounds(match[2]);
    if (!start) continue;
    const kind = end && start.first > end.last ? "reversed"
      : start.first > today ? "future-start"
      : end && end.first > today ? "future-end" : null;
    if (!kind) continue;
    const index = match.index ?? 0;
    findings.push({
      text: match[0],
      context: text.slice(Math.max(0, index - 80), Math.min(text.length, index + match[0].length + 80)),
      kind,
    });
  }
  return findings.slice(0, 30);
}
