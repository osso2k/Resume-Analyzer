export const scoreCategories = ["ATS", "toneAndStyle", "content", "structure", "skills"] as const;
type CategoryKey = typeof scoreCategories[number];

export const reviewRubric: Record<CategoryKey, { weight: number; criteria: Record<string, string> }> = {
  ATS: { weight: 20, criteria: {
    headings: "Recognizable section headings in the extracted text",
    terminology: "Relevant, clearly spelled out terminology",
    readability: "Text extraction and date labels are understandable",
  } },
  toneAndStyle: { weight: 15, criteria: {
    verbs: "Specific action verbs and clear ownership",
    consistency: "Consistent tense and point of view",
    clarity: "Concise, readable language without vague claims",
  } },
  content: { weight: 30, criteria: {
    impact: "Concrete outcomes or evidence of impact",
    specificity: "Specific contributions and technical details",
    relevance: "Substantive experience relevant to the target role",
  } },
  structure: { weight: 15, criteria: {
    organization: "Logical section order and grouping",
    chronology: "Clear dates and chronological context",
    scannability: "Readable bullets and manageable text length",
  } },
  skills: { weight: 20, criteria: {
    alignment: "Evidence for the target role's stated requirements",
    demonstration: "Skills demonstrated in projects or work",
    depth: "Relevant depth and specificity of demonstrated skills",
  } },
};

export function buildFeedbackJsonSchema(hasJobDescription: boolean) {
  const categories = Object.fromEntries(scoreCategories.map((name) => [name, {
    type: "object",
    properties: {
      ratings: {
        type: "object",
        properties: Object.fromEntries(Object.keys(reviewRubric[name].criteria).map((id) => [id, {
          type: "object",
          properties: {
            level: { type: "integer", enum: [0, 1, 2, 3, 4] },
            reason: { type: "string", minLength: 1, maxLength: 400 },
          },
          required: ["level", "reason"],
          additionalProperties: false,
        }])),
        required: Object.keys(reviewRubric[name].criteria),
        additionalProperties: false,
      },
      tips: {
        type: "array",
        minItems: 1,
        maxItems: 2,
        items: {
          type: "object",
          properties: {
            type: { type: "string", enum: ["good", "improve"] },
            tip: { type: "string", minLength: 1, maxLength: 180 },
            evidence: { type: "string", minLength: 8, maxLength: 240 },
            explanation: { type: "string", minLength: 1, maxLength: 800 },
          },
          required: ["type", "tip", "evidence", "explanation"],
          additionalProperties: false,
        },
      },
    },
    required: ["ratings", "tips"],
    additionalProperties: false,
  }]));
  return {
    type: "object",
    properties: {
      ...categories,
      roleAlignment: {
        type: "array",
        minItems: hasJobDescription ? 1 : 0,
        maxItems: hasJobDescription ? 6 : 0,
        items: {
          type: "object",
          properties: {
            requirement: { type: "string", minLength: 4, maxLength: 240 },
            assessment: { type: "string", enum: ["strong", "partial", "missing"] },
            evidence: { type: "string", maxLength: 240 },
            reason: { type: "string", minLength: 1, maxLength: 500 },
          },
          required: ["requirement", "assessment", "evidence", "reason"],
          additionalProperties: false,
        },
      },
    },
    required: [...scoreCategories, "roleAlignment"],
    additionalProperties: false,
  };
}

export function normalizeEvidence(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function hasSourceEvidence(evidence: unknown, resumeText: string): evidence is string {
  return typeof evidence === "string" &&
    normalizeEvidence(evidence).length >= 8 && evidence.length <= 240 &&
    normalizeEvidence(resumeText).includes(normalizeEvidence(evidence));
}

export function parseFeedback(value: unknown, resumeText: string, jobDescription = ""): Feedback | null {
  if (!value || typeof value !== "object") return null;
  const result = value as Record<string, unknown>;
  const categories = {} as Record<CategoryKey, FeedbackCategory>;
  let weightedScore = 0;
  for (const name of scoreCategories) {
    const category = result[name] as Record<string, unknown> | undefined;
    if (!category || typeof category.ratings !== "object" || !category.ratings || Array.isArray(category.ratings) ||
      !Array.isArray(category.tips) || category.tips.length < 1 || category.tips.length > 5 ||
      !category.tips.every((tip) =>
        !!tip && typeof tip.tip === "string" && tip.tip.length > 0 && tip.tip.length <= 180 &&
        (tip.type === "good" || tip.type === "improve") && hasSourceEvidence(tip.evidence, resumeText) &&
        typeof tip.explanation === "string" && tip.explanation.length > 0 && tip.explanation.length <= 800)) return null;
    const ratings = category.ratings as Record<string, unknown>;
    const criteria = reviewRubric[name].criteria;
    if (Object.keys(ratings).length !== Object.keys(criteria).length) return null;
    const checkedRatings: RubricRating[] = [];
    for (const [id, label] of Object.entries(criteria)) {
      const rating = ratings[id] as Record<string, unknown> | undefined;
      if (!rating || typeof rating.level !== "number" || !Number.isInteger(rating.level) ||
        rating.level < 0 || rating.level > 4 || typeof rating.reason !== "string" ||
        !rating.reason.trim() || rating.reason.length > 400) return null;
      checkedRatings.push({ id, label, level: rating.level, reason: rating.reason });
    }
    const score = Math.round(checkedRatings.reduce((sum, rating) => sum + rating.level, 0) / (checkedRatings.length * 4) * 100);
    categories[name] = { score, tips: category.tips as FeedbackTip[], ratings: checkedRatings };
    weightedScore += score * reviewRubric[name].weight / 100;
  }
  let roleAlignment: RoleAlignment[] | undefined;
  if (jobDescription.trim()) {
    if (!Array.isArray(result.roleAlignment) || result.roleAlignment.length < 1 || result.roleAlignment.length > 6) return null;
    roleAlignment = [];
    const seen = new Set<string>();
    for (const item of result.roleAlignment) {
      if (!item || typeof item.requirement !== "string" || item.requirement.length > 240 ||
        normalizeEvidence(item.requirement).length < 4 ||
        !normalizeEvidence(jobDescription).includes(normalizeEvidence(item.requirement)) ||
        !["strong", "partial", "missing"].includes(item.assessment) ||
        typeof item.reason !== "string" || !item.reason.trim() || item.reason.length > 500) return null;
      const requirement = normalizeEvidence(item.requirement);
      if (seen.has(requirement)) return null;
      seen.add(requirement);
      if (item.assessment !== "missing" && !hasSourceEvidence(item.evidence, resumeText)) return null;
      roleAlignment.push({
        requirement: item.requirement,
        assessment: item.assessment,
        ...(item.assessment !== "missing" ? { evidence: item.evidence } : {}),
        reason: item.reason,
      });
    }
  }
  return { ...categories, overallScore: Math.round(weightedScore), ...(roleAlignment ? { roleAlignment } : {}) };
}
