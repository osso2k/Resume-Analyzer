import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import FileUploader from "~/components/FileUploader";
import { extractResumeText } from "~/lib/pdf-text";
import { generateUUID } from "~/lib/utils";

const reviewStages = [
  { id: "extract", label: "Reading your PDF" },
  { id: "analysis", label: "Reviewing for the role" },
  { id: "format", label: "Structuring feedback" },
  { id: "evidence", label: "Checking résumé evidence" },
  { id: "verification", label: "Double-checking feedback" },
] as const;
type ReviewStage = typeof reviewStages[number]["id"];

export default function ReviewForm() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<ReviewStage>("extract");
  const [failedStage, setFailedStage] = useState<ReviewStage | null>(null);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const jobTitle = String(form.get("jobTitle") ?? "").trim();
    const companyName = String(form.get("companyName") ?? "").trim();
    const jobDescription = String(form.get("jobDescription") ?? "").trim();
    if (!file) return setError("Add a PDF resume to continue.");
    if (!jobTitle) return setError("Add the role you’re applying for.");

    setBusy(true);
    setFailedStage(null);
    setStage("extract");
    let failureStage: ReviewStage = "extract";
    try {
      const resumeText = await extractResumeText(file);
      failureStage = "analysis";
      setStage("analysis");
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jobTitle, companyName, jobDescription }),
      });
      const result = await response.json() as { feedback?: Feedback; error?: string; stage?: string };
      if (!response.ok || !result.feedback) {
        failureStage = reviewStages.some((item) => item.id === result.stage) ? result.stage as ReviewStage : "analysis";
        throw new Error(`${reviewStages.find((item) => item.id === failureStage)?.label} failed. ${result.error || "Please try again."}`);
      }
      setStage("evidence");
      const id = generateUUID();
      const report: ResumeReport = {
        id,
        fileName: file.name,
        jobTitle,
        companyName,
        createdAt: new Date().toISOString(),
        feedback: result.feedback,
      };
      sessionStorage.setItem(`resume-report:${id}`, JSON.stringify(report));
      navigate(`/overview/${id}`);
    } catch (cause) {
      setFailedStage(failureStage);
      setStage(failureStage);
      setError(cause instanceof Error ? cause.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="review-form" onSubmit={handleSubmit} id="review">
      <div className="form-head"><span className="step-chip">01</span><div><p className="eyebrow">Start your review</p><h2>What’s the next role?</h2></div></div>
      <div className="form-grid">
        <label className="field"><span>Role title <b>*</b></span><input name="jobTitle" placeholder="Product Designer" maxLength={120} required disabled={busy} /></label>
        <label className="field"><span>Company <small>Optional</small></span><input name="companyName" placeholder="Company name" maxLength={120} disabled={busy} /></label>
      </div>
      <label className="field description-field"><span>Role description <small>Optional</small></span><textarea name="jobDescription" placeholder="Paste the role details for a more tailored review…" rows={2} maxLength={8000} disabled={busy} /></label>
      <FileUploader file={file} onFileSelect={setFile} disabled={busy} />
      {(busy || failedStage) && <ol className="review-checkpoints" aria-label="Review progress" aria-live="polite">
        {reviewStages.map((item, index) => {
          const currentIndex = reviewStages.findIndex((candidate) => candidate.id === stage);
          const failedIndex = failedStage ? reviewStages.findIndex((candidate) => candidate.id === failedStage) : -1;
          const state = failedIndex === index ? "failed" : index < currentIndex ? "complete" : index === currentIndex ? "current" : "pending";
          return <li key={item.id} data-state={state} aria-current={state === "current" ? "step" : undefined}>
            <span className="checkpoint-mark" aria-hidden="true">{state === "complete" ? "✓" : state === "failed" ? "!" : String(index + 1).padStart(2, "0")}</span>
            <span>{item.label}</span>
          </li>;
        })}
      </ol>}
      <p className="form-error" role="alert">{error}</p>
      <div className="submit-row"><p className="privacy-copy"><span aria-hidden="true">✳</span> PDF · 10 MB max · Resume text is sent to the AI provider for review</p><button className="button button-primary analyze-button" type="submit" disabled={busy}>{busy ? <><span className="spinner" /> {reviewStages.find((item) => item.id === stage)?.label}…</> : <>Review my resume <span aria-hidden="true">↗</span></>}</button></div>
      <p className="fine-print">Feedback is guidance, not a hiring prediction.</p>
    </form>
  );
}
