const categories = [
  { key: "toneAndStyle", label: "Tone & voice" },
  { key: "content", label: "Evidence & impact" },
  { key: "structure", label: "Structure" },
  { key: "skills", label: "Role alignment" },
] as const;

export default function Summary({ feedback }: { feedback: Feedback }) {
  return (
    <section className="summary-card" aria-labelledby="summary-heading">
      <div className="summary-top"><div><p className="eyebrow">THE QUICK READ</p><h2 id="summary-heading">Your review at a glance.</h2></div><span className="summary-mark" aria-hidden="true">✳</span></div>
      <div className="summary-categories">
        {categories.map(({ key, label }) => {
          const score = feedback[key].score;
          return <div className="summary-category" key={key}><div className="summary-category-title"><span>{label}</span><strong>{score}</strong></div><div className="score-track"><span style={{ width: `${score}%` }} /></div></div>;
        })}
      </div>
    </section>
  );
}
