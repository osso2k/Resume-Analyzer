import { useEffect, useRef, useState } from "react";
import { stripInternalEvidenceReferences } from "~/lib/feedback-validation";

const labels: Record<StandOutAction["category"], string> = {
  resume: "Resume", online_presence: "Online presence", project: "Project", skills: "Skills", networking: "Networking", storytelling: "Storytelling", other: "Next step",
};

export default function CareerKit({ report }: { report: ResumeReport }) {
  const careerKit = report.careerKit;
  const [draft, setDraft] = useState(stripInternalEvidenceReferences(careerKit?.introductionDraft ?? ""));
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraft(stripInternalEvidenceReferences(careerKit?.introductionDraft ?? ""));
  }, [careerKit?.introductionDraft]);

  useEffect(() => {
    if (!careerKit || !draft) return;
    try {
      const key = `resume-report:${report.id}`;
      const saved = sessionStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved) as ResumeReport;
        sessionStorage.setItem(key, JSON.stringify({ ...parsed, careerKit: { ...careerKit, introductionDraft: draft } }));
      }
    } catch {
      // Keep the editor usable even if browser storage is unavailable.
    }
  }, [careerKit, draft, report.id]);

  if (!careerKit) return null;

  async function copyDraft() {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      textareaRef.current?.focus();
      textareaRef.current?.select();
      const copiedFallback = document.execCommand("copy");
      setCopied(copiedFallback);
      setCopyError(copiedFallback ? "" : "Select and copy your introduction manually.");
      window.setTimeout(() => setCopied(false), 2200);
    }
  }

  return <>
    <section className="career-kit-section" aria-labelledby="standout-heading">
      <div className="career-section-heading"><p className="eyebrow">YOUR NEXT CHAPTER</p><h2 id="standout-heading">Ways to <em>stand out.</em></h2><p>Ideas shaped around your direction. Start with the step that feels most useful right now.</p></div>
      <div className="standout-actions">{careerKit.actions.map((action, index) => <article className="standout-action" key={`${action.category}-${action.title}`}><div className="standout-action-meta"><span>{String(index + 1).padStart(2, "0")}</span><span>{labels[action.category]}</span></div><h3>{stripInternalEvidenceReferences(action.title)}</h3><p>{stripInternalEvidenceReferences(action.why)}</p><div className="action-first-step"><span>TRY THIS FIRST</span><p>{stripInternalEvidenceReferences(action.firstStep)}</p></div></article>)}</div>
    </section>
    <section className="introduction-section" aria-labelledby="introduction-heading">
      <div className="introduction-header"><div><p className="eyebrow">A 30-SECOND INTRODUCTION</p><h2 id="introduction-heading">A first draft, in <em>your voice.</em></h2><p>Use it as a starting point. Edit anything that doesn’t sound like you.</p></div><span className="intro-time">~ 30 SEC</span></div>
      <div className="intro-scaffold" aria-label="Introduction template structure">
        <div><span>01 · WHO YOU ARE</span><p>{report.profileAnswers?.field ? `Your role or focus in ${report.profileAnswers.field}` : "Your professional identity"}</p></div>
        <div><span>02 · WHAT YOU BRING</span><p>{report.profileAnswers?.strongestArea || report.profileAnswers?.skills || "A strength, skill, or example that shows it"}</p></div>
        <div><span>03 · WHERE YOU’RE GOING</span><p>{report.jobTitle ? `The ${report.jobTitle} work you want to do next` : "The kind of opportunity you’re looking for"}</p></div>
      </div>
      <label className="intro-editor-label" htmlFor="intro-draft">Your editable introduction</label>
      <textarea ref={textareaRef} id="intro-draft" className="intro-editor" value={draft} onChange={(event) => setDraft(event.target.value)} rows={5} maxLength={900} />
      <div className="intro-actions"><p>Draft edits are kept with this browser session.</p><button type="button" className="button button-secondary" onClick={copyDraft} disabled={!draft.trim()}>{copied ? "Copied ✓" : "Copy introduction"}</button></div>
      <p className="intro-copy-status" role="status" aria-live="polite">{copyError || (copied ? "Introduction copied to clipboard." : "")}</p>
    </section>
  </>;
}
