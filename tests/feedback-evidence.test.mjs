import test from "node:test";
import assert from "node:assert/strict";
import { loadTypeScript } from "./load-typescript.mjs";

const { parseFeedback, parseCareerKit, hasSourceEvidence, scoreCategories, reviewRubric, buildFeedbackJsonSchema, buildEvidenceExcerpts, hydrateEvidenceIds } = await loadTypeScript(new URL("../app/lib/feedback-validation.ts", import.meta.url));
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

test("checks job requirements and resume evidence against their respective sources", () => {
  const input = report();
  const description = "Experience with FastAPI and automated testing.";
  input.roleAlignment = [
    { requirement: "FastAPI", assessment: "strong", evidence: "Implemented a FastAPI backend", reason: "Backend work is explicit." },
    { requirement: "automated testing", assessment: "missing", reason: "No testing is described." },
  ];
  assert.equal(parseFeedback(input, resume, description).roleAlignment.length, 2);
  input.roleAlignment[0].evidence = "Built a testing framework";
  assert.equal(parseFeedback(input, resume, description), null);
  input.roleAlignment[0].evidence = "Implemented a FastAPI backend";
  input.roleAlignment[0].requirement = "Kubernetes";
  assert.equal(parseFeedback(input, resume, description), null);
  assert.equal(parseFeedback(report(), resume, description), null);
  assert.equal(parseFeedback(report(), resume).roleAlignment, undefined);
});

test("builds strict schemas for reviews with and without a job description", () => {
  const withDescription = buildFeedbackJsonSchema(true);
  const withoutDescription = buildFeedbackJsonSchema(false);
  assert.deepEqual(withDescription.required, [...scoreCategories, "roleAlignment", "careerKit"]);
  assert.equal(withDescription.properties.roleAlignment.minItems, 1);
  assert.equal(withoutDescription.properties.roleAlignment.maxItems, 0);
  assert.equal(withDescription.additionalProperties, false);
  const tipSchema = withDescription.properties.ATS.properties.tips.items;
  const alignmentSchema = withDescription.properties.roleAlignment.items;
  assert.deepEqual(tipSchema.properties.evidenceId.enum, [0]);
  assert.deepEqual(tipSchema.required, ["type", "tip", "evidenceId", "explanation"]);
  assert.ok(alignmentSchema.properties.evidenceId.enum.includes(-1));
  assert.deepEqual(alignmentSchema.required, ["requirement", "assessment", "evidenceId", "reason"]);
  assert.equal(withDescription.properties.careerKit.properties.actions.maxItems, 5);
});

test("validates complete, bounded career next steps", () => {
  const kit = { actions: ["resume", "online_presence", "project"].map((category) => ({ category, title: "Make one improvement", why: "This matches your stated direction.", firstStep: "Choose one example to refine this week." })), introductionDraft: "I work in product design and bring a thoughtful, evidence-led approach to the problems I take on. I am now looking for a role where I can contribute to clear, useful experiences." };
  assert.equal(parseCareerKit(kit).actions.length, 3);
  assert.equal(parseCareerKit({ ...kit, actions: kit.actions.slice(0, 2) }), null);
  assert.equal(parseCareerKit({ ...kit, introductionDraft: "Too short" }), null);
});

test("resolves model evidence IDs to exact resume excerpts before validation", () => {
  const source = "EXPERIENCE\nBuilt a scheduling API with TypeScript and PostgreSQL.\nImproved query time by 28 percent.";
  const excerpts = buildEvidenceExcerpts(source);
  const id = excerpts.findIndex((excerpt) => excerpt.includes("scheduling API"));
  assert.notEqual(id, -1);

  const raw = report();
  for (const key of scoreCategories) {
    raw[key].tips[0].evidenceId = id;
    delete raw[key].tips[0].evidence;
  }
  const hydrated = hydrateEvidenceIds(raw, excerpts);
  assert.equal(hydrated.ATS.tips[0].evidence, excerpts[id]);
  assert.equal(hydrated.ATS.tips[0].evidenceId, undefined);
  assert.ok(parseFeedback(hydrated, source));
});
