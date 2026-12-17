import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import ATS from "~/components/ATS";
import Details from "~/components/Details";
import Summary from "~/components/Summary";
import RoleAlignment from "~/components/RoleAlignment";
import CareerKit from "~/components/CareerKit";

export const meta = () => [
  { title: "Resume notes · Resume Reviewer" },
  { name: "description", content: "Your resume review and next steps." },
];

export default function Overview() {
  const { id } = useParams();
  const [report, setReport] = useState<ResumeReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    try {
      const saved = sessionStorage.getItem(`resume-report:${id}`);
      if (saved) setReport(JSON.parse(saved) as ResumeReport);
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  if (loading) return <main className="site-shell report-loading"><span className="spinner spinner-dark" /><p>Gathering your notes…</p></main>;
  if (!report) {
    return <main className="site-shell report-page"><header className="report-nav page-wrap"><Link to="/" className="brand" aria-label="Resume Reviewer home"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link></header><div className="missing-report"><span className="eyebrow">REVIEW NOT FOUND</span><h1>Let’s start<br /><em>fresh.</em></h1><p>This review is no longer in this browser session.</p><Link to="/review" className="button button-primary">Start a new review <span aria-hidden="true">↗</span></Link></div></main>;
  }

  const date = new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(report.createdAt));
  return (
    <main className="site-shell report-page">
      <header className="report-nav page-wrap"><Link to="/" className="brand" aria-label="Resume Reviewer home"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link><div className="report-nav-actions"><Link to="/history" className="report-history-link">History</Link><Link to="/pricing" className="report-history-link">Pricing</Link><Link to="/review" className="button button-secondary">New review <span aria-hidden="true">＋</span></Link></div></header>
      <section className="report-hero page-wrap">
        <div className="report-breadcrumb"><Link to="/">Home</Link><span>/</span><span>Your review</span></div>
        <div className="report-heading"><div><p className="eyebrow">REVIEW · {date.toUpperCase()}</p><h1>Your story,<br /><em>sharper.</em></h1><p className="report-subtitle"><strong>{report.fileName}</strong> · {report.jobTitle}{report.companyName ? <> at {report.companyName}</> : ""}</p></div><div className="report-score-wrap"><div className="report-score"><strong>{report.feedback.overallScore}</strong><span>/ 100</span></div><p>Resume readiness</p><small>Guidance, not a hiring prediction</small></div></div>
      </section>
      <section className="report-content page-wrap">
        <div className="report-main-column">
          <Summary feedback={report.feedback} />
          <RoleAlignment matches={report.feedback.roleAlignment} />
          <ATS score={report.feedback.ATS.score} suggestions={report.feedback.ATS.tips} ratings={report.feedback.ATS.ratings} />
          <Details feedback={report.feedback} />
          <CareerKit report={report} />
        </div>
        <aside className="report-aside"><div className="aside-card"><span className="aside-index">A NOTE ON SCORES</span><p>Use these scores as a starting point. Your experience is more than a number.</p><div className="aside-line" /><span className="aside-index">KEEP YOUR VOICE</span><p>Use what feels true to your work.</p>{report.feedback.verification && <><div className="aside-line" /><span className="aside-index">REVIEW CHECK</span><p>{report.feedback.verification === "deep" ? "A second model checked the draft feedback." : "Supporting excerpts were checked against the extracted résumé text."}</p></>}</div><Link to="/review" className="aside-link">Another role <span aria-hidden="true">↗</span></Link></aside>
      </section>
      <footer className="site-footer page-wrap"><Link to="/" className="brand"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link><span>Thoughtful tools for the next chapter.</span><span>© {new Date().getFullYear()} Resume Reviewer</span></footer>
    </main>
  );
}
