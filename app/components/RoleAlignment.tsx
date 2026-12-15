const assessmentLabels = { strong: "Strong match", partial: "Partial match", missing: "No evidence shown" };

export default function RoleAlignment({ matches }: { matches?: RoleAlignment[] }) {
  return (
    <section className="alignment-card" aria-labelledby="alignment-heading">
      <p className="eyebrow">ROLE COMPARISON</p>
      <h2 id="alignment-heading">Evidence for the role.</h2>
      {matches?.length ? (
        <>
          <p>Selected requirements from the job description, compared with your résumé.</p>
          <div className="alignment-list">
            {matches.map((match) => (
              <article key={match.requirement}>
                <span className={`alignment-status ${match.assessment}`}>{assessmentLabels[match.assessment]}</span>
                <h3>{match.requirement}</h3>
                <p>{match.reason}</p>
                {match.evidence && <blockquote className="tip-evidence">{match.evidence}</blockquote>}
              </article>
            ))}
          </div>
        </>
      ) : <p>A comparison with specific requirements is unavailable for this review. Add a job description to a new review for a closer comparison.</p>}
    </section>
  );
}
