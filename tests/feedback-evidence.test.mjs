import test from "node:test";
import assert from "node:assert/strict";
import { loadTypeScript } from "./load-typescript.mjs";

const { parseFeedback, hasSourceEvidence, scoreCategories, reviewRubric } = await loadTypeScript(new URL("../app/lib/feedback-validation.ts", import.meta.url));
const resume = "Implemented a FastAPI backend with a 10-player limit.";
const tip = { type: "good", tip: "Describes backend work.", evidence: "Implemented a FastAPI backend", explanation: "Names the contribution." };
const report = () => Object.fromEntries(scoreCategories.map((key) => [key, {
  ratings: Object.fromEntries(Object.keys(reviewRubric[key].criteria).map((id) => [id, { level: 3, reason: "Specific evidence." }])),
  tips: [{ ...tip }],
}]));

test("accepts excerpts with whitespace differences and calculates scores", () => {
  assert.equal(hasSourceEvidence("FastAPI  backend", resume), true);
  const parsed = parseFeedback(report(), resume);
  assert.equal(parsed.ATS.score, 75);
  assert.equal(parsed.overallScore, 75);
  assert.equal(parsed.content.ratings.length, 3);
});

test("rejects invented evidence and invalid ratings", () => {
  const invented = report();
  invented.ATS.tips[0].evidence = "Served 10000 users";
  assert.equal(parseFeedback(invented, resume), null);
  const invalid = report();
  invalid.content.ratings.impact.level = 5;
  assert.equal(parseFeedback(invalid, resume), null);
  invalid.content.ratings.impact.level = 1.5;
  assert.equal(parseFeedback(invalid, resume), null);
});

test("weights categories on the server and ignores model scores", () => {
  const input = report();
  for (const rating of Object.values(input.content.ratings)) rating.level = 4;
  input.overallScore = 100;
  const parsed = parseFeedback(input, resume);
  assert.equal(parsed.content.score, 100);
  assert.equal(parsed.overallScore, 83);
});
