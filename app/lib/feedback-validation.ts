export const scoreCategories = ["ATS", "toneAndStyle", "content", "structure", "skills"] as const;
type CategoryKey = typeof scoreCategories[number];

export const reviewRubric: Record<CategoryKey, { label: string; note: string; weight: number; criteria: Record<string, string> }> = {
  ATS: { label: "ATS clarity", note: "Structure and language for applicant systems", weight: 20, criteria: {
    headings: "Recognizable section headings in the extracted text",
    terminology: "Relevant, clearly spelled out terminology",
    readability: "Text extraction and date labels are understandable",
  } },
  toneAndStyle: { label: "Tone & voice", note: "How your experience sounds", weight: 15, criteria: {
    verbs: "Specific action verbs and clear ownership",
    consistency: "Consistent tense and point of view",
    clarity: "Concise, readable language without vague claims",
  } },
  content: { label: "Evidence & impact", note: "The outcomes behind your work", weight: 30, criteria: {
    impact: "Concrete outcomes or evidence of impact",
    specificity: "Specific contributions and technical details",
    relevance: "Substantive experience relevant to the target role",
  } },
  structure: { label: "Structure", note: "How easily your story scans", weight: 15, criteria: {
    organization: "Logical section order and grouping",
    chronology: "Clear dates and chronological context",
    scannability: "Readable bullets and manageable text length",
  } },
  skills: { label: "Skills evidence", note: "How clearly your skills support the target role", weight: 20, criteria: {
    alignment: "Evidence for the target role's stated requirements",
    demonstration: "Skills demonstrated in projects or work",
    depth: "Relevant depth and specificity of demonstrated skills",
  } },
};

export function stripInternalEvidenceReferences(text: string): string {
  return text.replace(/\s*\(?\s*evidence[\s_-]*id\s*[:#]?\s*\d+\s*\)?/gi, "").replace(/\s{2,}/g, " ").trim();
}

export function buildEvidenceExcerpts(resumeText: string, limit = 80): string[] {
  const candidates: string[] = [];
  for (const segment of resumeText.split(/\r?\n|(?<=[.!?])\s+/)) {
    const text = segment.replace(/\s+/g, " ").trim();
    if (text.length <= 180) {
      if (text.length >= 8) candidates.push(text);
      continue;
    }
    const words = text.split(" ");
    let excerpt = "";
    for (const word of words) {
      const next = excerpt ? excerpt + " " + word : word;
      if (next.length > 180 && excerpt.length >= 8) {
        candidates.push(excerpt);
        excerpt = word;
      } else {
        excerpt = next;
      }
    }
    if (excerpt.length >= 8) candidates.push(excerpt);
  }
  const unique = [...new Set(candidates)];
  if (unique.length <= limit) return unique;
  if (limit <= 1) return [unique[0]];
  return Array.from({ length: limit }, (_, index) => unique[Math.round(index * (unique.length - 1) / (limit - 1))]);
}

export function hydrateEvidenceIds(value: unknown, excerpts: string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const hydrated = { ...(value as Record<string, unknown>) };
  for (const name of scoreCategories) {
    const category = hydrated[name];
    if (!category || typeof category !== "object" || Array.isArray(category)) continue;
    const record = { ...(category as Record<string, unknown>) };
    if (Array.isArray(record.tips)) {
      record.tips = record.tips.map((tip) => {
        if (!tip || typeof tip !== "object" || Array.isArray(tip)) return tip;
        const item = { ...(tip as Record<string, unknown>) };
        const id = item.evidenceId;
        delete item.evidenceId;
        item.evidence = Number.isInteger(id) && (id as number) >= 0 ? excerpts[id as number] ?? "" : "";
        return item;
      });
    }
    hydrated[name] = record;
  }
  if (Array.isArray(hydrated.roleAlignment)) {
    hydrated.roleAlignment = hydrated.roleAlignment.map((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return entry;
      const item = { ...(entry as Record<string, unknown>) };
      const id = item.evidenceId;
      delete item.evidenceId;
      item.evidence = Number.isInteger(id) && (id as number) >= 0 ? excerpts[id as number] ?? "" : "";
      return item;
    });
  }
  return hydrated;
}

export function buildFeedbackJsonSchema(hasJobDescription: boolean, evidenceCount = 1) {
  const evidenceIds = Array.from({ length: Math.max(1, evidenceCount) }, (_, index) => index);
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
            evidenceId: { type: "integer", enum: evidenceIds },
            explanation: { type: "string", minLength: 1, maxLength: 800 },
          },
          required: ["type", "tip", "evidenceId", "explanation"],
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
            evidenceId: { type: "integer", enum: [-1, ...evidenceIds] },
            reason: { type: "string", minLength: 1, maxLength: 500 },
          },
          required: ["requirement", "assessment", "evidenceId", "reason"],
          additionalProperties: false,
        },
      },
      careerKit: {
        type: "object",
        properties: {
          actions: {
            type: "array", minItems: 3, maxItems: 5,
            items: {
              type: "object",
              properties: {
                category: { type: "string", enum: ["resume", "online_presence", "project", "skills", "networking", "storytelling", "other"] },
                title: { type: "string", minLength: 4, maxLength: 90 },
                why: { type: "string", minLength: 8, maxLength: 240 },
                firstStep: { type: "string", minLength: 8, maxLength: 200 },
              },
              required: ["category", "title", "why", "firstStep"],
              additionalProperties: false,
            },
          },
          introductionDraft: { type: "string", minLength: 40, maxLength: 900 },
        },
        required: ["actions", "introductionDraft"],
        additionalProperties: false,
      },
    },
    required: [...scoreCategories, "roleAlignment", "careerKit"],
    additionalProperties: false,
  };
}

export function parseCareerKit(value: unknown): CareerKit | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result = value as Record<string, unknown>;
  if (typeof result.introductionDraft !== "string" || result.introductionDraft.trim().length < 40 || result.introductionDraft.length > 900 ||
    !Array.isArray(result.actions) || result.actions.length < 3 || result.actions.length > 5) return null;
  const categories = ["resume", "online_presence", "project", "skills", "networking", "storytelling", "other"];
  const actions: StandOutAction[] = [];
  for (const item of result.actions) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const action = item as Record<string, unknown>;
    if (typeof action.category !== "string" || !categories.includes(action.category) ||
      typeof action.title !== "string" || action.title.trim().length < 4 || action.title.length > 90 ||
      typeof action.why !== "string" || action.why.trim().length < 8 || action.why.length > 240 ||
      typeof action.firstStep !== "string" || action.firstStep.trim().length < 8 || action.firstStep.length > 200) return null;
    actions.push({
      category: action.category as StandOutAction["category"],
      title: stripInternalEvidenceReferences(action.title),
      why: stripInternalEvidenceReferences(action.why),
      firstStep: stripInternalEvidenceReferences(action.firstStep),
    });
  }
  return { actions, introductionDraft: stripInternalEvidenceReferences(result.introductionDraft) };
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
