import { Link } from "react-router";
import ReviewForm from "~/components/ReviewForm";
import AccessSummary from "~/components/AccessSummary";

export function meta() {
  return [
    { title: "Resume Reviewer — Make your story easy to see" },
    { name: "description", content: "A clear, role-specific resume review with practical next steps." },
  ];
}

export default function Home() {
  return (
    <main className="site-shell landing-shell">
      <header className="topbar page-wrap">
        <Link to="/" className="brand reviewer-brand" aria-label="Resume Reviewer home"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link>
        <Link to="/history" className="review-history-nav">History <span aria-hidden="true">↗</span></Link>
      </header>
      <div className="page-wrap access-summary-wrap"><AccessSummary /></div>
      <div className="page-wrap intake-page"><ReviewForm /></div>
      <section className="approach-strip page-wrap" id="approach" aria-label="Review criteria"><span>One thoughtful read</span><i /><span>ATS clarity</span><b>✳</b><span>Stronger impact</span><b>✳</b><span>Role fit</span></section>
      <footer className="site-footer page-wrap"><Link to="/" className="brand"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link><span>Keep your voice. Sharpen your story.</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
