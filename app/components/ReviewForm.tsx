import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import FileUploader from "~/components/FileUploader";
import { extractResumeText } from "~/lib/pdf-text";
import { generateUUID } from "~/lib/utils";

export default function ReviewForm() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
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
    try {
      const resumeText = await extractResumeText(file);
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jobTitle, companyName, jobDescription }),
      });
      const result = await response.json() as { feedback?: Feedback; error?: string };
      if (!response.ok || !result.feedback) throw new Error(result.error || "We couldn’t complete the review. Try again.");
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
      <p className="form-error" role="alert">{error}</p>
      <div className="submit-row"><p className="privacy-copy"><span aria-hidden="true">✳</span> PDF · 10 MB max · Resume text is sent to the AI provider for review and verification</p><button className="button button-primary analyze-button" type="submit" disabled={busy}>{busy ? <><span className="spinner" /> Reading &amp; verifying…</> : <>Review my resume <span aria-hidden="true">↗</span></>}</button></div>
      <p className="fine-print">Feedback is guidance, not a hiring prediction.</p>
    </form>
  );
}
