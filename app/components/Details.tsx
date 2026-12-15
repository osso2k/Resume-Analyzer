import RubricDetails from "~/components/RubricDetails";

const groups = [
  { key: "toneAndStyle", label: "Tone & voice", note: "How your experience sounds" },
  { key: "content", label: "Evidence & impact", note: "The outcomes behind your work" },
  { key: "structure", label: "Structure", note: "How easily your story scans" },
  { key: "skills", label: "Role alignment", note: "Where your strengths meet the role" },
] as const;

export default function Details({ feedback }: { feedback: Feedback }) {
  return (
    <section className="details-section" aria-labelledby="details-heading">
      <div className="details-heading"><p className="eyebrow">THE THOUGHTFUL READ</p><h2 id="details-heading">What’s working, what’s next.</h2><p>Open a section to explore the detail.</p></div>
      <div className="details-list">
        {groups.map(({ key, label, note }, index) => {
          const category = feedback[key];
          return <details className="detail-group" key={key} open={index === 0}><summary><span className="detail-number">0{index + 1}</span><span className="detail-label"><strong>{label}</strong><small>{note}</small></span><span className="detail-score">{category.score}<small>/100</small></span><span className="detail-chevron" aria-hidden="true">＋</span></summary><div className="detail-tips">{category.tips.map((tip, tipIndex) => <article className="detail-tip" key={`${tip.tip}-${tipIndex}`}><span className={`tip-symbol ${tip.type}`} aria-hidden="true">{tip.type === "good" ? "✓" : "↗"}</span><div><h3>{tip.tip}</h3>{tip.explanation && <p>{tip.explanation}</p>}{tip.evidence && <blockquote className="tip-evidence">{tip.evidence}</blockquote>}</div></article>)}</div><RubricDetails ratings={category.ratings} /></details>;
        })}
      </div>
    </section>
  );
}
