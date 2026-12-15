export const scoreCategories = ["ATS", "toneAndStyle", "content", "structure", "skills"] as const;

export function normalizeEvidence(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function hasSourceEvidence(evidence: unknown, resumeText: string): evidence is string {
  return typeof evidence === "string" &&
    normalizeEvidence(evidence).length >= 8 && evidence.length <= 240 &&
    normalizeEvidence(resumeText).includes(normalizeEvidence(evidence));
}

export function validateFeedback(value: unknown, resumeText: string): value is Feedback {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  if (typeof result.overallScore !== "number" || !Number.isFinite(result.overallScore) ||
    result.overallScore < 0 || result.overallScore > 100) return false;
  return scoreCategories.every((name) => {
    const category = result[name] as Record<string, unknown> | undefined;
    return !!category && typeof category.score === "number" && Number.isFinite(category.score) &&
      category.score >= 0 && category.score <= 100 &&
      Array.isArray(category.tips) && category.tips.length > 0 && category.tips.length <= 5 &&
      category.tips.every((tip) =>
        !!tip && typeof tip.tip === "string" && tip.tip.length > 0 && tip.tip.length <= 180 &&
        (tip.type === "good" || tip.type === "improve") && hasSourceEvidence(tip.evidence, resumeText) &&
        (tip.explanation === undefined || (typeof tip.explanation === "string" && tip.explanation.length <= 800)));
  });
}
