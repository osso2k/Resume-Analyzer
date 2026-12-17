import RubricDetails from "~/components/RubricDetails";
import { reviewRubric, scoreCategories } from "~/lib/feedback-validation";

export default function Details({ feedback }: { feedback: Feedback }) {
  return (
    <section className="details-section" aria-labelledby="details-heading">
      <div className="details-heading"><p className="eyebrow">THE THOUGHTFUL READ</p><h2 id="details-heading">What’s working, what’s next.</h2><p>Open a section to explore the detail.</p></div>
      <div className="details-list">
        {scoreCategories.filter((key) => key !== "ATS").map((key, index) => {
          const category = feedback[key];
          return <details className="detail-group" key={key} open={index === 0}><summary><span className="detail-number">0{index + 1}</span><span className="detail-label"><strong>{reviewRubric[key].label}</strong><small>{reviewRubric[key].note}</small></span><span className="detail-score">{category.score}<small>/100</small></span><span className="detail-chevron" aria-hidden="true">＋</span></summary><div className="detail-tips">{category.tips.map((tip, tipIndex) => <article className="detail-tip" key={`${tip.tip}-${tipIndex}`}><span className={`tip-symbol ${tip.type}`} aria-hidden="true">{tip.type === "good" ? "✓" : "↗"}</span><div><h3>{tip.tip}</h3>{tip.explanation && <p>{tip.explanation}</p>}{tip.evidence && <blockquote className="tip-evidence">{tip.evidence}</blockquote>}</div></article>)}</div><RubricDetails ratings={category.ratings} /></details>;
        })}
      </div>
    </section>
  );
}
