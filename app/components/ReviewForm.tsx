import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import FileUploader from "~/components/FileUploader";
import { extractResumeText } from "~/lib/pdf-text";
import { generateUUID } from "~/lib/utils";

const reviewStages = [
  { id: "extract", label: "Reading your PDF" },
  { id: "analysis", label: "Reviewing your story" },
  { id: "format", label: "Shaping practical feedback" },
  { id: "evidence", label: "Checking résumé evidence" },
  { id: "career_kit", label: "Preparing your next steps" },
] as const;
type ReviewStage = typeof reviewStages[number]["id"];
const prompts: { key: keyof ProfileAnswers; eyebrow: string; title: string; detail: string; placeholder: string; required?: boolean; multiline?: boolean; choices?: string[] }[] = [
  { key: "field", eyebrow: "Your direction", title: "What field do you work in?", detail: "This gives your review a useful professional context.", placeholder: "For example, product design, healthcare, finance…", required: true },
  { key: "targetRole", eyebrow: "Your next move", title: "What position are you targeting?", detail: "We’ll use this to focus the review and your next steps.", placeholder: "For example, Senior Product Designer", required: true },
  { key: "strongestArea", eyebrow: "Your strengths", title: "Where do you feel strongest in your field?", detail: "Choose one or add your own. Skip this if you’re still figuring it out.", placeholder: "Or describe it in your own words…", choices: ["Craft & execution", "Research & insight", "Technical depth", "Communication", "Leadership"] },
  { key: "proudProject", eyebrow: "Your work", title: "What piece of work are you proud of?", detail: "A project, launch, client outcome, or moment of growth all count.", placeholder: "A sentence or two is plenty…", multiline: true },
  { key: "impact", eyebrow: "The difference you made", title: "What changed because of your work?", detail: "Share a result if you know it. We won’t invent numbers where you don’t.", placeholder: "A measurable result, a smoother process, a customer outcome…", multiline: true },
  { key: "skills", eyebrow: "Your toolkit", title: "Which skills do you want to be known for?", detail: "Name the skills you use with confidence or want to foreground.", placeholder: "For example, SQL, facilitation, stakeholder communication…", multiline: true },
  { key: "preferredWork", eyebrow: "Your energy", title: "What kind of work brings out your best?", detail: "This can help make your introduction feel like you.", placeholder: "For example, solving ambiguous problems with a small team…", multiline: true },
  { key: "differentiator", eyebrow: "What makes you, you", title: "What perspective or experience sets you apart?", detail: "A different path, industry knowledge, or way of working can all be an edge.", placeholder: "Share anything you’d want a future teammate to know…", multiline: true },
  { key: "onlinePresence", eyebrow: "Your presence", title: "Where can people see more of your work?", detail: "A portfolio, LinkedIn, GitHub, publication, or no link yet are all useful context.", placeholder: "Paste a link or tell us what you’d like to build…", choices: ["LinkedIn", "Portfolio / personal site", "GitHub / Behance", "Writing / talks", "Not yet"] },
  { key: "companyName", eyebrow: "Optional context", title: "Is there a particular role or company in mind?", detail: "Add a company or paste the job description for a closer role match. Both are optional.", placeholder: "Company name" },
];
const blankAnswers: ProfileAnswers = { field: "", targetRole: "" };

export default function ReviewForm() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [answers, setAnswers] = useState<ProfileAnswers>(blankAnswers);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<ReviewStage>("extract");
  const [failedStage, setFailedStage] = useState<ReviewStage | null>(null);
  const [error, setError] = useState("");
  const [accessReason, setAccessReason] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  function move(next: number) {
    if (step < prompts.length && step < 2 && !answers[prompts[step].key]?.trim()) {
      setError("Add a little context before moving on.");
      return;
    }
    setError("");
    setAccessReason("");
    setDirection(next >= prompts.length ? 1 : next > step ? 1 : -1);
    setStep(next);
    window.setTimeout(() => headingRef.current?.focus(), reduceMotion ? 0 : 300);
  }

  function updateAnswer(key: keyof ProfileAnswers, value: string) {
    setAnswers((current) => ({ ...current, [key]: value }));
    if (error) setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!file) return setError("Add a PDF resume to continue.");
    if (!answers.targetRole.trim()) return setError("Go back and add the role you’re targeting.");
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
        body: JSON.stringify({ resumeText, jobTitle: answers.targetRole.trim(), companyName: answers.companyName?.trim() ?? "", jobDescription: answers.jobDescription?.trim() ?? "", profileAnswers: answers }),
      });
      const result = await response.json() as { feedback?: Feedback; careerKit?: CareerKit; error?: string; stage?: string; code?: string };
      if (!response.ok || !result.feedback || !result.careerKit) {
        if (result.stage === "access") setAccessReason(result.code ?? "access");
        failureStage = reviewStages.some((item) => item.id === result.stage) ? result.stage as ReviewStage : "analysis";
        throw new Error(`${reviewStages.find((item) => item.id === failureStage)?.label} failed. ${result.error || "Please try again."}`);
      }
      setStage("career_kit");
      const id = generateUUID();
      const report: ResumeReport = {
        id, fileName: file.name, jobTitle: answers.targetRole.trim(), companyName: answers.companyName?.trim() ?? "",
        createdAt: new Date().toISOString(), feedback: result.feedback, careerKit: result.careerKit, profileAnswers: answers,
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

  const current = prompts[step];
  const hasValue = Boolean(answers[current?.key]?.trim());
  const variants = reduceMotion ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } } : {
    enter: (dir: number) => ({ opacity: 0, x: dir * 42, filter: "blur(5px)" }),
    center: { opacity: 1, x: 0, filter: "blur(0px)" },
    exit: (dir: number) => ({ opacity: 0, x: dir * -42, filter: "blur(5px)" }),
  };

  return (
    <section className="intake-shell" id="review" aria-label="Personalized resume review">
      <div className="intake-context">
        <p className="eyebrow"><span className="eyebrow-rule" /> A MORE HUMAN KIND OF REVIEW</p>
        <h2>First, let’s get to know <em>you.</em></h2>
        <p>Ten small prompts help us make your feedback and next steps feel relevant to the person behind the résumé.</p>
        <div className="intake-note"><span className="note-mark">✳</span><p>Your answers and résumé go to our AI provider for this review. The app saves your answers with the report only in this browser session.</p></div>
      </div>
      <div className="intake-card">
        <div className="intake-progress-row"><span>{step < 10 ? `PROMPT ${String(step + 1).padStart(2, "0")} / 10` : "YOUR MATERIALS"}</span><span>{step < 10 ? "ABOUT 2 MINUTES" : "FINAL STEP"}</span></div>
        <div className="intake-progress-track" role="progressbar" aria-label="Intake progress" aria-valuemin={0} aria-valuemax={11} aria-valuenow={step + 1}><span style={{ width: `${((step + 1) / 11) * 100}%` }} /></div>
        <AnimatePresence mode="wait" custom={direction}>
          {step < 10 ? <motion.div key={`prompt-${step}`} custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: reduceMotion ? 0.12 : 0.36, ease: direction > 0 ? [0.22, 1, 0.36, 1] : [0.4, 0, 1, 1] }}>
            <div className="intake-question">
              <span className="intake-step-index">{String(step + 1).padStart(2, "0")}</span>
              <p className="eyebrow">{current.eyebrow}</p>
              <h3 ref={headingRef} tabIndex={-1}>{current.title}{current.required && <span className="required-mark"> *</span>}</h3>
              <p className="intake-detail">{current.detail}</p>
              {current.choices && <div className="choice-row" aria-label={`${current.title} suggestions`}>{current.choices.map((choice) => <button key={choice} type="button" className={`choice-chip ${answers[current.key] === choice ? "selected" : ""}`} onClick={() => updateAnswer(current.key, answers[current.key] === choice ? "" : choice)}>{choice}</button>)}</div>}
              {current.multiline ? <textarea aria-label={current.title} placeholder={current.placeholder} rows={3} maxLength={700} value={answers[current.key] ?? ""} onChange={(e) => updateAnswer(current.key, e.target.value)} /> : <input aria-label={current.title} placeholder={current.placeholder} maxLength={step === 1 || step === 9 ? 120 : 180} value={answers[current.key] ?? ""} onChange={(e) => updateAnswer(current.key, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); move(step + 1); } }} />}
              {step === 9 && <label className="field intake-job-description"><span>Job description <small>Optional</small></span><textarea rows={4} maxLength={8000} placeholder="Paste the role details for a closer match…" value={answers.jobDescription ?? ""} onChange={(e) => updateAnswer("jobDescription", e.target.value)} /></label>}
              <p className="form-error" role="alert">{error}</p>
              <div className="intake-controls"><button type="button" className="text-button intake-back" onClick={() => move(step - 1)} disabled={step === 0}>← <span>Back</span></button><div className="intake-next-controls">{!current.required && <button type="button" className="text-button intake-skip" onClick={() => move(step + 1)}>Skip</button>}<button type="button" className="button button-primary" onClick={() => move(step + 1)} disabled={current.required && !hasValue}>Continue <span aria-hidden="true">↗</span></button></div></div>
            </div>
          </motion.div> : <motion.div key="upload" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: reduceMotion ? 0.12 : 0.36, ease: direction > 0 ? [0.22, 1, 0.36, 1] : [0.4, 0, 1, 1] }}>
            <form className="intake-upload" onSubmit={handleSubmit}>
              <button type="button" className="text-button intake-back upload-back" onClick={() => move(9)} disabled={busy}>← <span>Back to your details</span></button>
              <div className="form-head"><span className="step-chip">11</span><div><p className="eyebrow">Now, your résumé</p><h3 ref={headingRef} tabIndex={-1}>Bring your experience into focus.</h3></div></div>
              <FileUploader file={file} onFileSelect={setFile} disabled={busy} />
              {(busy || failedStage) && <ol className="review-checkpoints" aria-label="Review progress" aria-live="polite">{reviewStages.map((item, index) => { const currentIndex = reviewStages.findIndex((candidate) => candidate.id === stage); const failedIndex = failedStage ? reviewStages.findIndex((candidate) => candidate.id === failedStage) : -1; const state = failedIndex === index ? "failed" : index < currentIndex ? "complete" : index === currentIndex ? "current" : "pending"; return <li key={item.id} data-state={state} aria-current={state === "current" ? "step" : undefined}><span className="checkpoint-mark" aria-hidden="true">{state === "complete" ? "✓" : state === "failed" ? "!" : String(index + 1).padStart(2, "0")}</span><span>{item.label}</span></li>; })}</ol>}
              <p className="form-error" role="alert">{error}</p>
              {accessReason && <p className="access-guidance">{accessReason === "guest_used" || accessReason === "ip_limit" ? <>Continue with <Link to="/auth">a free account</Link> to claim your account review.</> : accessReason === "daily_limit" ? "Your next review is available tomorrow." : accessReason === "payment_required" ? <>You’ve used your free review. <Link to="/pricing">See the $4.99 daily access plan.</Link></> : "Please sign in again, then retry your review."}</p>}
              <div className="submit-row"><p className="privacy-copy"><span aria-hidden="true">✳</span> PDF · 10 MB max · Your résumé and work-related answers go to our AI provider for this review.</p><button className="button button-primary analyze-button" type="submit" disabled={busy || !file}>{busy ? <><span className="spinner" /> {reviewStages.find((item) => item.id === stage)?.label}…</> : <>Review my résumé <span aria-hidden="true">↗</span></>}</button></div>
              <div className="history-shortcut"><Link to="/history">View recent reviews <span aria-hidden="true">↗</span></Link></div>
              <p className="fine-print">Feedback is guidance, not a hiring prediction. Your answers stay in this browser session report.</p>
            </form>
          </motion.div>}
        </AnimatePresence>
      </div>
    </section>
  );
}
