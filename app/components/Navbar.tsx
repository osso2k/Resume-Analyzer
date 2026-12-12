import { Link } from "react-router";

export default function Navbar() {
  return (
    <header className="topbar page-wrap">
      <Link to="/" className="brand" aria-label="Resume Atelier home">
        <span className="brand-mark" aria-hidden="true">r.</span>
        <span>resume<span className="brand-light">atelier</span></span>
      </Link>
      <nav className="topnav" aria-label="Main navigation">
        <a href="/#approach">How it works</a>
      </nav>
      <Link to="/#review" className="button button-dark topbar-cta">Start review <span aria-hidden="true">↗</span></Link>
    </header>
  );
}
