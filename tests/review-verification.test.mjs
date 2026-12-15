import test from "node:test";
import assert from "node:assert/strict";
import { loadTypeScript } from "./load-typescript.mjs";

const { applyVerification } = await loadTypeScript(new URL("../app/lib/review-verification.ts", import.meta.url));
const { parseFeedback, scoreCategories, reviewRubric } = await loadTypeScript(new URL("../app/lib/feedback-validation.ts", import.meta.url));
const resume = "Implemented a FastAPI backend with a 10-player limit.";

function fixture() {
  const draft = Object.fromEntries(scoreCategories.map((key) => [key, {
    ratings: Object.fromEntries(Object.keys(reviewRubric[key].criteria).map((id) => [id, { level: 3, reason: "Evidence is specific." }])),
    tips: [
      { type: "good", tip: "Names the backend.", evidence: "Implemented a FastAPI backend", explanation: "The tool is explicit." },
      { type: "improve", tip: "Clarify scope.", evidence: "10-player limit", explanation: "The limit describes capacity." },
    ],
  }]));
  draft.roleAlignment = [{ requirement: "FastAPI", assessment: "strong", evidence: "Implemented a FastAPI backend", reason: "Direct evidence." }];
  const feedback = parseFeedback(draft, resume, "Experience with FastAPI");
  const verdict = {
    tips: Object.fromEntries(scoreCategories.map((key) => [key, [true, true]])),
    ratings: Object.fromEntries(scoreCategories.map((key) => [key, Object.fromEntries(feedback[key].ratings.map((rating) => [rating.id, true]))])),
    roleAlignment: [true],
  };
  return { feedback, verdict };
}

test("removes unsupported tips while keeping verified feedback", () => {
  const { feedback, verdict } = fixture();
  verdict.tips.ATS[1] = false;
  const verified = applyVerification(feedback, verdict);
  assert.equal(verified.ATS.tips.length, 1);
  assert.equal(feedback.ATS.tips.length, 2);
});

test("rejects unverified scores, empty categories, and malformed checks", () => {
  const { feedback, verdict } = fixture();
  verdict.ratings.content.impact = false;
  assert.equal(applyVerification(feedback, verdict), null);
  verdict.ratings.content.impact = true;
  verdict.tips.ATS = [false, false];
  assert.equal(applyVerification(feedback, verdict), null);
  verdict.tips.ATS = [true];
  assert.equal(applyVerification(feedback, verdict), null);
});

test("requires verification of job comparisons", () => {
  const { feedback, verdict } = fixture();
  verdict.roleAlignment = [false];
  assert.equal(applyVerification(feedback, verdict), null);
  delete verdict.roleAlignment;
  assert.equal(applyVerification(feedback, verdict), null);
});
