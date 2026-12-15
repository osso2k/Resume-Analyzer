import test from "node:test";
import assert from "node:assert/strict";
import { loadTypeScript } from "./load-typescript.mjs";

const { validateFeedback, hasSourceEvidence, scoreCategories } = await loadTypeScript(new URL("../app/lib/feedback-validation.ts", import.meta.url));
const resume = "Implemented a FastAPI backend with a 10-player limit.";
const tip = { type: "good", tip: "Describes backend work.", evidence: "Implemented a FastAPI backend" };
const report = () => ({
  overallScore: 75,
  ...Object.fromEntries(scoreCategories.map((key) => [key, { score: 75, tips: [{ ...tip }] }])),
});

test("accepts excerpts with whitespace differences", () => {
  assert.equal(hasSourceEvidence("FastAPI  backend", resume), true);
  assert.equal(validateFeedback(report(), resume), true);
});

test("rejects invented evidence and nonfinite scores", () => {
  const invented = report();
  invented.ATS.tips[0].evidence = "Served 10000 users";
  assert.equal(validateFeedback(invented, resume), false);
  const invalid = report();
  invalid.overallScore = NaN;
  assert.equal(validateFeedback(invalid, resume), false);
});
