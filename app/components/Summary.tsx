import { reviewRubric, scoreCategories } from "~/lib/feedback-validation";

export default function Summary({ feedback }: { feedback: Feedback }) {
  const weightNotes = scoreCategories.map((key) => `${reviewRubric[key].label} ${reviewRubric[key].weight}%`).join(" · ");
  return (
    <section className="summary-card" aria-labelledby="summary-heading">
      <div className="summary-top"><div><p className="eyebrow">THE QUICK READ</p><h2 id="summary-heading">Your review at a glance.</h2></div><span className="summary-mark" aria-hidden="true">✳</span></div>
      <div className="summary-categories">
        {scoreCategories.map((key) => {
          const score = feedback[key].score;
          return <div className="summary-category" key={key}><div className="summary-category-title"><span>{reviewRubric[key].label}</span><strong>{score}</strong></div><div className="score-track"><span style={{ width: `${score}%` }} /></div></div>;
        })}
      </div>
      <p className="score-method-note"><strong>Overall score</strong> is a weighted average across all five areas: {weightNotes}.</p>
    </section>
  );
}
