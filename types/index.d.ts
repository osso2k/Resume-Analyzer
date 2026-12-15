interface FeedbackTip {
  type: "good" | "improve";
  tip: string;
  explanation?: string;
  evidence?: string;
}

interface FeedbackCategory {
  score: number;
  tips: FeedbackTip[];
}

interface Feedback {
  overallScore: number;
  ATS: FeedbackCategory;
  toneAndStyle: FeedbackCategory;
  content: FeedbackCategory;
  structure: FeedbackCategory;
  skills: FeedbackCategory;
}

interface ResumeReport {
  id: string;
  fileName: string;
  companyName: string;
  jobTitle: string;
  createdAt: string;
  feedback: Feedback;
}
