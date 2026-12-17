import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { ReactNode } from "react";

type AccessSummaryData = {
  configured: boolean;
  signedIn?: boolean;
  freeReviewsRemaining?: number;
  guestReviewsRemaining?: number | null;
  paidAccess?: boolean;
  dailyReviewAvailable?: boolean;
  error?: string;
};

export default function AccessSummary() {
  const [summary, setSummary] = useState<AccessSummaryData | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/review-access", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const data = await response.json() as AccessSummaryData;
        if (!response.ok) throw new Error(data.error || "We couldn’t load your review allowance.");
        setSummary(data);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setSummary({ configured: false, error: error instanceof Error ? error.message : "We couldn’t load your review allowance." });
      });
    return () => controller.abort();
  }, [retry]);

  let message = "Guest access includes 1 free review. Sign in for 1 additional free review.";
  let action: ReactNode = <Link to="/auth">Sign in <span aria-hidden="true">↗</span></Link>;
  let status = "Your starting access";

  if (summary?.configured && summary.signedIn) {
    if (summary.paidAccess) {
      message = summary.dailyReviewAvailable ? "Your access includes 1 review today." : "You’ve used today’s review. Your next one is available tomorrow.";
      action = summary.dailyReviewAvailable ? null : <Link to="/pricing">View pricing <span aria-hidden="true">↗</span></Link>;
      status = "Lifetime access";
    } else if ((summary.freeReviewsRemaining ?? 0) > 0) {
      const remaining = summary.freeReviewsRemaining ?? 0;
      message = `You have ${remaining} free ${remaining === 1 ? "review" : "reviews"}. After that, unlock 1 review per day for $4.99 once.`;
      action = null;
      status = "Your account access";
    } else {
      message = "Your free account review has been used. Unlock 1 review per day for $4.99 once.";
      action = <Link to="/pricing">See the $4.99 plan <span aria-hidden="true">↗</span></Link>;
      status = "Free review used";
    }
  } else if (summary?.configured) {
    const remaining = summary.guestReviewsRemaining ?? 0;
    if (remaining > 0) {
      message = `You have ${remaining} free guest ${remaining === 1 ? "review" : "reviews"}. Sign in to get 1 more free review.`;
      status = "Guest access";
    } else {
      message = "Your free guest review has been used. Sign in to get 1 more free review.";
      status = "Guest review used";
    }
  } else if (summary?.error) {
    message = summary.error;
    action = <button type="button" onClick={() => { setSummary(null); setRetry((value) => value + 1); }}>Try again</button>;
    status = "Allowance unavailable";
  }

  return (
    <aside className="access-summary" aria-live="polite" aria-busy={summary === null}>
      <span className="access-summary-mark" aria-hidden="true">01</span>
      <div className="access-summary-copy"><span>{summary === null ? "CHECKING YOUR ACCESS" : status.toUpperCase()}</span><p>{summary === null ? "Checking your free review…" : message}</p></div>
      {action && <div className="access-summary-action">{action}</div>}
    </aside>
  );
}
