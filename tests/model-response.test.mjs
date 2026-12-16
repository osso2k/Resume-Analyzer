import test from "node:test";
import assert from "node:assert/strict";
import { loadTypeScript } from "./load-typescript.mjs";

const { getModelOutput, emptyModelOutputError } = await loadTypeScript(new URL("../app/lib/model-response.ts", import.meta.url));

test("reads standard string and text-part responses", () => {
  assert.equal(getModelOutput({ choices: [{ message: { content: "  {\"ok\":true}  " } }] }).text, "{\"ok\":true}");
  assert.equal(getModelOutput({ choices: [{ message: { content: [{ type: "text", text: "{\"ok\":" }, { type: "text", text: "true}" }] } }] }).text, "{\"ok\":\ntrue}");
});

test("explains empty, truncated, and refused model responses", () => {
  assert.equal(emptyModelOutputError("length", false).includes("output limit"), true);
  assert.equal(emptyModelOutputError("stop", true).includes("declined"), true);
  assert.equal(getModelOutput({ choices: [{ finish_reason: "length", message: { content: null } }] }).finishReason, "length");
});
