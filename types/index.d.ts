interface FeedbackTip {
  type: "good" | "improve";
  tip: string;
  explanation?: string;
  evidence?: string;
}

interface FeedbackCategory {
  score: number;
  tips: FeedbackTip[];
  ratings?: RubricRating[];
}

interface RubricRating {
  id: string;
  label: string;
  level: number;
  reason: string;
}

interface Feedback {
  overallScore: number;
  ATS: FeedbackCategory;
  toneAndStyle: FeedbackCategory;
  content: FeedbackCategory;
  structure: FeedbackCategory;
  skills: FeedbackCategory;
  roleAlignment?: RoleAlignment[];
  verification?: "source" | "deep";
}

interface RoleAlignment {
  requirement: string;
  assessment: "strong" | "partial" | "missing";
  evidence?: string;
  reason: string;
}

interface ResumeReport {
  id: string;
  fileName: string;
  companyName: string;
  jobTitle: string;
  createdAt: string;
  feedback: Feedback;
}
