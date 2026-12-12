import { Link } from "react-router";
import ReviewForm from "~/components/ReviewForm";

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
      </header>
      <section className="hero-compact page-wrap">
        <div className="hero-compact-copy">
          <p className="eyebrow"><span className="eyebrow-rule" /> YOUR NEXT MOVE, IN FOCUS</p>
          <h1>Make your story easy to <em>see.</em></h1>
          <p className="hero-compact-description">Role-specific resume feedback. Clear next steps.</p>
          <div className="hero-orbit-art" aria-hidden="true"><span className="hero-orbit-ring ring-a" /><span className="hero-orbit-ring ring-b" /><span className="hero-orbit-core">✳</span><span className="orbit-label label-top">YOUR EXPERIENCE</span><span className="orbit-label label-bottom">THE RIGHT ROLE</span></div>
          <p className="hero-caption"><span>01</span> Clear, practical feedback in about a minute.</p>
        </div>
        <ReviewForm />
      </section>
      <section className="approach-strip page-wrap" id="approach" aria-label="Review criteria"><span>One thoughtful read</span><i /><span>ATS clarity</span><b>✳</b><span>Stronger impact</span><b>✳</b><span>Role fit</span></section>
      <footer className="site-footer page-wrap"><Link to="/" className="brand"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link><span>Keep your voice. Sharpen your story.</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
