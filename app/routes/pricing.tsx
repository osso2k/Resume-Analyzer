import { Link } from "react-router";
import AccessSummary from "~/components/AccessSummary";

export function meta() {
  return [
    { title: "Pricing · Resume Reviewer" },
    { name: "description", content: "Start free, then unlock daily résumé reviews with a one-time payment." },
  ];
}

const freeFeatures = [
  "1 résumé review as a guest",
  "1 additional review after sign-in",
  "Evidence-backed, role-specific feedback",
  "Practical ideas to stand out",
];

const paidFeatures = [
  "1 résumé review every day",
  "All review and career guidance features",
  "Role-specific, evidence-backed feedback",
  "One-time payment · no monthly bill",
];

export default function PricingPage() {
  return (
    <main className="site-shell report-page pricing-page">
      <header className="report-nav page-wrap">
        <Link to="/" className="brand" aria-label="Resume Reviewer home"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link>
        <div className="report-nav-actions"><Link to="/history" className="report-history-link">History</Link><Link to="/review" className="button button-secondary">New review <span aria-hidden="true">＋</span></Link></div>
      </header>
      <div className="page-wrap access-summary-wrap"><AccessSummary /></div>

      <section className="pricing-hero page-wrap" aria-labelledby="pricing-title">
        <p className="eyebrow">CLEAR FEEDBACK. CLEAR PRICE.</p>
        <h1 id="pricing-title">Pricing</h1>
        <p>Start with a free review. When you’re ready, get one thoughtful résumé review each day for one simple payment.</p>
        <div className="pricing-promise"><span aria-hidden="true">✳</span><span>Pay once. Come back whenever you need a clearer next step.</span></div>
      </section>

      <section className="pricing-plans page-wrap" aria-label="Resume Reviewer plans">
        <article className="pricing-plan pricing-plan-free">
          <div className="pricing-plan-top"><p className="eyebrow">A GOOD PLACE TO BEGIN</p><h2>Free</h2><p>Try a thoughtful review and see where your story can grow.</p></div>
          <p className="pricing-price"><strong>$0</strong><span>to start</span></p>
          <Link to="/review" className="button button-secondary pricing-cta">Start with a free review <span aria-hidden="true">↗</span></Link>
          <ul>{freeFeatures.map((feature) => <li key={feature}><span aria-hidden="true">✳</span>{feature}</li>)}</ul>
          <p className="pricing-note">Your guest review is followed by one more free review when you create an account.</p>
        </article>

        <article className="pricing-plan pricing-plan-paid">
          <div className="pricing-ribbon">EARLY ACCESS</div>
          <div className="pricing-plan-top"><p className="eyebrow">FOR YOUR NEXT CHAPTER</p><h2>Daily access</h2><p>Keep getting clear, practical guidance as your goals evolve.</p></div>
          <p className="pricing-price"><strong>$4.99</strong><span>one time</span></p>
          <button className="button button-primary pricing-cta" type="button" disabled aria-describedby="checkout-note">Unlock daily reviews <span aria-hidden="true">↗</span></button>
          <ul>{paidFeatures.map((feature) => <li key={feature}><span aria-hidden="true">✳</span>{feature}</li>)}</ul>
          <p className="pricing-note" id="checkout-note">Checkout is being prepared. Your one-time purchase will include a limit of one review per day.</p>
        </article>
      </section>

      <section className="pricing-footnote page-wrap"><p className="eyebrow">A NOTE ON YOUR REVIEW</p><p>Feedback is career guidance, not a hiring prediction. Your résumé and work-related answers are sent to our AI provider for each review.</p><Link to="/review">Return to your review <span aria-hidden="true">↗</span></Link></section>
      <footer className="site-footer page-wrap"><Link to="/" className="brand"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link><span>Keep your voice. Sharpen your story.</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}
