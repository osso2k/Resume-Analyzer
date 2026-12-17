import { useEffect, useState } from "react";
import { Link } from "react-router";

export const meta = () => [
  { title: "Review history · Resume Reviewer" },
  { name: "description", content: "Return to recent résumé reviews from this browser session." },
];

function readReports() {
  const reports: ResumeReport[] = [];
  for (let index = 0; index < sessionStorage.length; index += 1) {
    const key = sessionStorage.key(index);
    if (!key?.startsWith("resume-report:")) continue;
    try {
      const report = JSON.parse(sessionStorage.getItem(key) ?? "null") as ResumeReport | null;
      if (
        report && typeof report.id === "string" && typeof report.fileName === "string" &&
        typeof report.jobTitle === "string" && typeof report.createdAt === "string" &&
        typeof report.feedback?.overallScore === "number"
      ) reports.push(report);
    } catch {
      // Ignore malformed session entries; they cannot be opened as reports.
    }
  }
  return reports.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export default function HistoryPage() {
  const [reports, setReports] = useState<ResumeReport[] | null>(null);

  useEffect(() => {
    setReports(readReports());
  }, []);

  return (
    <main className="site-shell report-page history-page">
      <header className="report-nav page-wrap">
        <Link to="/" className="brand" aria-label="Resume Reviewer home"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link>
        <Link to="/review" className="button button-secondary">New review <span aria-hidden="true">＋</span></Link>
      </header>

      <section className="history-hero page-wrap" aria-labelledby="history-title">
        <div className="report-breadcrumb"><Link to="/">Home</Link><span>/</span><span>History</span></div>
        <div className="history-heading">
          <div>
            <p className="eyebrow">YOUR WORK, IN ONE PLACE</p>
            <h1 id="history-title">Review<br /><em>history.</em></h1>
            <p className="history-intro-copy">Pick up where you left off. Your completed reviews are kept in this browser session.</p>
          </div>
          <div className="history-stamp" aria-hidden="true"><span>RR</span><small>SESSION<br />ARCHIVE</small></div>
        </div>
      </section>

      <section className="history-list page-wrap" aria-labelledby="recent-reviews-title" aria-busy={reports === null}>
        <div className="history-list-heading">
          <div><p className="eyebrow">THE PAPER TRAIL</p><h2 id="recent-reviews-title">Recent reviews</h2></div>
          {reports && <span className="history-count">{String(reports.length).padStart(2, "0")} {reports.length === 1 ? "REVIEW" : "REVIEWS"}</span>}
        </div>

        {reports === null ? <p className="history-status" role="status">Gathering your reviews…</p> : reports.length === 0 ? (
          <div className="history-empty">
            <span className="history-empty-mark" aria-hidden="true">✳</span>
            <div><h3>Your next chapter starts here.</h3><p>Once you finish a résumé review, it will appear here so you can return to its notes.</p></div>
            <Link to="/review" className="button button-primary">Start a review <span aria-hidden="true">↗</span></Link>
          </div>
        ) : (
          <ol className="history-entries">
            {reports.map((report, index) => {
              const date = new Date(report.createdAt);
              const formattedDate = Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
              return (
                <li className="history-entry" key={report.id}>
                  <span className="history-entry-number">{String(index + 1).padStart(2, "0")}</span>
                  <div className="history-entry-main">
                    <p className="history-entry-date">{formattedDate}</p>
                    <h3>{report.fileName}</h3>
                    <p className="history-entry-role">{report.jobTitle}{report.companyName ? ` · ${report.companyName}` : ""}</p>
                  </div>
                  <div className="history-entry-score" aria-label={`Resume readiness ${report.feedback.overallScore} out of 100`}><strong>{report.feedback.overallScore}</strong><span>/100</span></div>
                  <Link to={`/overview/${encodeURIComponent(report.id)}`} className="history-entry-link">Open review <span aria-hidden="true">↗</span></Link>
                </li>
              );
            })}
          </ol>
        )}
        <p className="history-privacy">Only this browser session can see these reviews. Closing the session clears this history.</p>
      </section>

      <footer className="site-footer page-wrap"><Link to="/" className="brand"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link><span>Keep your voice. Sharpen your story.</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
