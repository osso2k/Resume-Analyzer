import RubricDetails from "~/components/RubricDetails";

export default function ATS({
  score,
  suggestions,
  ratings,
}: {
  score: number;
  suggestions: FeedbackTip[];
  ratings?: RubricRating[];
}) {
  return (
    <section className="ats-card" aria-labelledby="ats-heading">
      <div className="ats-heading"><div><p className="eyebrow">THE FIRST PASS</p><h2 id="ats-heading">Readable by the systems, clear to the people.</h2></div><div className="ats-score"><strong>{score}</strong><span>/100</span></div></div>
      <p className="ats-description">Applicant tracking systems look for clear structure and relevant language. Here’s how yours reads at a glance.</p>
      <div className="ats-tips">
        {suggestions.map((suggestion, index) => <div className="ats-tip" key={`${suggestion.tip}-${index}`}><span className={`tip-symbol ${suggestion.type}`} aria-hidden="true">{suggestion.type === "good" ? "✓" : "↗"}</span><div><p>{suggestion.tip}</p>{suggestion.explanation && <p>{suggestion.explanation}</p>}{suggestion.evidence && <blockquote className="tip-evidence">{suggestion.evidence}</blockquote>}</div></div>)}
      </div>
      <RubricDetails ratings={ratings} />
      <p className="ats-disclaimer">An ATS score is an estimate, not a guarantee of passing any employer’s screening system.</p>
    </section>
  );
}
