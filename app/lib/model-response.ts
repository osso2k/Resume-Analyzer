type ModelMessage = {
  content?: string | Array<{ type?: string; text?: string }> | null;
  refusal?: string | null;
};
type ModelChoice = { message?: ModelMessage; finish_reason?: string | null };
type ModelResult = { choices?: ModelChoice[] };

export function getModelOutput(value: unknown): {
  text: string;
  finishReason: string | null;
  refused: boolean;
} {
  if (!value || typeof value !== "object") return { text: "", finishReason: null, refused: false };
  const result = value as ModelResult;
  const choice = result.choices?.[0];
  const message = choice?.message;
  const content = typeof message?.content === "string"
    ? message.content
    : Array.isArray(message?.content)
      ? message.content.filter((part) => part?.type === "text" && typeof part.text === "string").map((part) => part.text).join("\n")
      : "";
  return {
    text: content.trim(),
    finishReason: choice?.finish_reason ?? null,
    refused: Boolean(message?.refusal),
  };
}

export function emptyModelOutputError(finishReason: string | null, refused: boolean): string {
  if (refused) return "The configured AI model declined to review this résumé. Check the selected model and try again.";
  if (finishReason === "length") return "The configured AI model ran out of response space. Choose a model with a larger output limit.";
  return "The configured AI model returned no feedback. Try again, or ask the administrator to check the selected model.";
}
