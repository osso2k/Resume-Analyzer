import { scoreCategories } from "./feedback-validation";

// The verifier can discard findings, but cannot add claims to the report.
export function applyVerification(feedback: Feedback, value: unknown): Feedback | null {
  if (!value || typeof value !== "object") return null;
  const verdict = value as Record<string, unknown>;
  const tips = verdict.tips as Record<string, unknown> | undefined;
  const ratings = verdict.ratings as Record<string, unknown> | undefined;
  if (!tips || !ratings || typeof tips !== "object" || typeof ratings !== "object") return null;
  const verified = { ...feedback };
  for (const key of scoreCategories) {
    const category = feedback[key];
    const tipChecks = tips[key];
    const ratingChecks = ratings[key] as Record<string, unknown> | undefined;
    if (!Array.isArray(tipChecks) || tipChecks.length !== category.tips.length ||
      !tipChecks.every((check) => typeof check === "boolean") || !ratingChecks ||
      !category.ratings?.length || !category.ratings.every((rating) => ratingChecks[rating.id] === true)) return null;
    const supported = category.tips.filter((_, index) => tipChecks[index] === true);
    if (!supported.length) return null;
    verified[key] = { ...category, tips: supported };
  }
  if (feedback.roleAlignment) {
    const checks = verdict.roleAlignment;
    if (!Array.isArray(checks) || checks.length !== feedback.roleAlignment.length ||
      !checks.every((check) => typeof check === "boolean")) return null;
    verified.roleAlignment = feedback.roleAlignment.filter((_, index) => checks[index] === true);
    if (!verified.roleAlignment.length) return null;
  }
  return verified;
}
