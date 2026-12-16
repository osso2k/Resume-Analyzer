import test from "node:test";
import assert from "node:assert/strict";
import { loadTypeScript } from "./load-typescript.mjs";

const { findDateRanges } = await loadTypeScript(new URL("../app/lib/resume-dates.ts", import.meta.url));
const now = new Date("2026-12-15T12:00:00Z");

test("recognizes the example projects and expected degree without false project warnings", () => {
  const text = "Splicetify Aug 2026 – Nov 2026\nForkymarket June 2026 – Aug 2026\nResume Reviewer Jul 2025 – Aug 2025\nEducation Sep. 2025 – May 2029";
  assert.deepEqual(findDateRanges(text, now).map(({ kind, text }) => ({ kind, text })), [
    { kind: "future-end", text: "Sep. 2025 – May 2029" },
  ]);
});

test("distinguishes reversed ranges, future starts, and ongoing work", () => {
  const findings = findDateRanges("Jan 2026 – Mar 2025; Jan 2027 – Present; 2024 – Current; Dec 2026 – Present", now);
  assert.deepEqual(findings.map(({ kind }) => kind), ["reversed", "future-start"]);
});

test("does not infer exact days from year or month precision", () => {
  assert.deepEqual(findDateRanges("2026 – Present; Dec 2026 – Present; 2025 – 2026", now), []);
});

test("recognizes an explicitly expected graduation date", () => {
  const findings = findDateRanges("Bachelor of Science Sep. 2025 – Expected May 2029", now);
  assert.deepEqual(findings.map(({ text, kind }) => ({ text, kind })), [
    { text: "Sep. 2025 – Expected May 2029", kind: "future-end" },
  ]);
});
