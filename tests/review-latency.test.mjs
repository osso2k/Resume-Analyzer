import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { createServer } from "vite";

test("default review completes with one provider request", async () => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
    appType: "custom",
    resolve: { alias: { "~": resolve("app") } },
  });
  const originalFetch = globalThis.fetch;
  const originalEnv = { ...process.env };
  try {
    process.env.OPENROUTER_API_KEY = "mock";
    process.env.OPENROUTER_MODEL = "mock";
    delete process.env.REVIEW_VERIFICATION_MODE;
    const { action } = await server.ssrLoadModule("/app/routes/api.analyze.ts");
    const { scoreCategories, reviewRubric } = await server.ssrLoadModule("/app/lib/feedback-validation.ts");
    const draft = Object.fromEntries(scoreCategories.map((key) => [key, {
      ratings: Object.fromEntries(Object.keys(reviewRubric[key].criteria).map((id) => [id, { level: 3, reason: "Specific work is described." }])),
      tips: [{ type: "good", tip: "Names the backend.", evidenceId: 0, explanation: "The framework is explicit." }],
    }]));
    draft.roleAlignment = [];
    draft.careerKit = {
      actions: ["resume", "online_presence", "project"].map((category) => ({ category, title: "Refine a clear example", why: "This fits the stated target role.", firstStep: "Pick one example and outline its result." })),
      introductionDraft: "I am a software engineer who enjoys building useful products and solving practical problems. I have worked on backend systems and live scoreboards, and I am looking for a role where I can bring that experience to a thoughtful engineering team.",
    };
    let calls = 0;
    let sentBody;
    globalThis.fetch = async (_url, options) => {
      calls++;
      sentBody = JSON.parse(options.body);
      return Response.json({ choices: [{ message: { content: JSON.stringify(draft) } }] });
    };
    let requestId = 0;
    const makeRequest = () => new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "x-forwarded-for": `review-test-${++requestId}` },
      body: JSON.stringify({ resumeText: "Implemented a FastAPI backend with a 10-player limit. Built live scoreboards for multiplayer rooms.", jobTitle: "Software Engineer", profileAnswers: { field: "Software", targetRole: "Software Engineer" } }),
    });
    const response = await action({ request: makeRequest() });
    assert.equal(sentBody.response_format.type, "json_schema");
    assert.equal(sentBody.response_format.json_schema.strict, true);
    assert.equal(sentBody.model, "mock");
    assert.equal(sentBody.max_tokens, 8192);
    assert.equal(sentBody.reasoning.effort, "medium");
    assert.deepEqual(sentBody.response_format.json_schema.schema.properties.ATS.properties.tips.items.properties.evidenceId.enum, [0, 1]);
    assert.deepEqual(sentBody.response_format.json_schema.schema.properties.ATS.properties.tips.items.required, ["type", "tip", "evidenceId", "explanation"]);
    assert.equal(calls, 1);
    assert.equal(response.status, 200);
    const responseBody = await response.json();
    assert.equal(responseBody.feedback.verification, "source");
    assert.equal(responseBody.careerKit.actions.length, 3);
    assert.match(response.headers.get("Server-Timing"), /analysis;dur=/);

    const unsupportedCitation = structuredClone(draft);
    for (const key of scoreCategories) unsupportedCitation[key].tips[0].evidenceId = 99;
    globalThis.fetch = async () => Response.json({ choices: [{ message: { content: JSON.stringify(unsupportedCitation) } }] });
    const rejected = await action({ request: makeRequest() });
    assert.equal(rejected.status, 502);
    assert.equal((await rejected.json()).stage, "evidence");

    globalThis.fetch = async () => Response.json({ choices: [{ message: { content: "{truncated" } }] });
    const malformed = await action({ request: makeRequest() });
    assert.equal(malformed.status, 502);
    assert.match((await malformed.json()).error, /incomplete review/i);

    calls = 0;
    globalThis.fetch = async (_url, options) => {
      calls++;
      if (calls === 1) return Response.json({ choices: [{ finish_reason: "length", message: { content: "{truncated" } }] });
      assert.equal(JSON.parse(options.body).max_tokens, 12000);
      return Response.json({ choices: [{ message: { content: JSON.stringify(draft) } }] });
    };
    const recovered = await action({ request: makeRequest() });
    assert.equal(recovered.status, 200);
    assert.equal(calls, 2);

    process.env.REVIEW_VERIFICATION_MODE = "deep";
    calls = 0;
    globalThis.fetch = async (_url, options) => {
      calls++;
      const input = calls === 2 ? JSON.parse(JSON.parse(options.body).messages[1].content).draft : null;
      const verdict = input && {
        tips: Object.fromEntries(scoreCategories.map((key) => [key, input[key].tips.map(() => true)])),
        ratings: Object.fromEntries(scoreCategories.map((key) => [key, Object.fromEntries(input[key].ratings.map((rating) => [rating.id, true]))])),
      };
      return Response.json({ choices: [{ message: { content: JSON.stringify(verdict || draft) } }] });
    };
    const deep = await action({ request: makeRequest() });
    assert.equal(deep.status, 200);
    assert.equal(calls, 2);
    assert.equal((await deep.json()).feedback.verification, "deep");

    delete process.env.REVIEW_VERIFICATION_MODE;
    globalThis.fetch = async () => { throw new DOMException("Timed out", "TimeoutError"); };
    const timeout = await action({ request: makeRequest() });
    assert.equal(timeout.status, 504);
    assert.match((await timeout.json()).error, /provider took too long/i);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalEnv.OPENROUTER_API_KEY === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalEnv.OPENROUTER_API_KEY;
    if (originalEnv.OPENROUTER_MODEL === undefined) delete process.env.OPENROUTER_MODEL;
    else process.env.OPENROUTER_MODEL = originalEnv.OPENROUTER_MODEL;
    if (originalEnv.REVIEW_VERIFICATION_MODE === undefined) delete process.env.REVIEW_VERIFICATION_MODE;
    else process.env.REVIEW_VERIFICATION_MODE = originalEnv.REVIEW_VERIFICATION_MODE;
    await server.close();
  }
});
