export default function RubricDetails({ ratings }: { ratings?: RubricRating[] }) {
  if (!ratings?.length) return null;
  return (
    <details className="rubric-details">
      <summary>How this score was calculated</summary>
      <p>Each criterion is rated from 0 (no evidence) to 4 (exceptional evidence).</p>
      <ul>
        {ratings.map((rating) => (
          <li key={rating.id}><strong>{rating.label} · {rating.level}/4</strong><span>{rating.reason}</span></li>
        ))}
      </ul>
    </details>
  );
}
