import { useState, type FormEvent } from "react";
import { Link, useLoaderData, useNavigate } from "react-router";
import type { Route } from "./+types/auth";
import { getSupabaseBrowserClient } from "~/lib/supabase.client";
import { createSupabaseServerClient, isSupabaseConfigured } from "~/lib/supabase.server";

export function meta() {
  return [
    { title: "Sign in — Resume Reviewer" },
    { name: "description", content: "Sign in to save your review access and continue your next step." },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const callbackFailed = url.searchParams.get("error") === "callback";
  if (!isSupabaseConfigured()) {
    return Response.json({ configured: false, email: null, reset: url.searchParams.get("reset") === "1", callbackFailed });
  }
  const { supabase, appendAuthCookies } = createSupabaseServerClient(request);
  const { data: { user } } = await supabase.auth.getUser();
  return Response.json(
    { configured: true, email: user?.email ?? null, reset: url.searchParams.get("reset") === "1", callbackFailed },
    { headers: appendAuthCookies() },
  );
}

type AuthMode = "signin" | "signup" | "reset";

export default function AuthPage() {
  const { configured, email: currentEmail, reset, callbackFailed } = useLoaderData<typeof loader>() as {
    configured: boolean;
    email: string | null;
    reset: boolean;
    callbackFailed: boolean;
  };
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>(reset ? "reset" : "signin");
  const [email, setEmail] = useState<string>(currentEmail ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!configured) {
      setError("Sign in is not configured yet. Please try again later.");
      return;
    }
    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (mode === "reset") {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setMessage("Your password has been updated. You’re signed in.");
        window.setTimeout(() => navigate("/review"), 900);
      } else if (mode === "signup") {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (signupError) throw signupError;
        if (data.session) navigate("/review");
        else setMessage("Check your email for a confirmation link. You can sign in after confirming your address.");
      } else {
        const { error: signinError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signinError) throw signinError;
        navigate("/review");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t complete sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setError("");
    setMessage("");
    if (!configured) {
      setError("Sign in is not configured yet. Please try again later.");
      return;
    }
    setBusy(true);
    try {
      const { error: oauthError } = await getSupabaseBrowserClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (oauthError) throw oauthError;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Google sign in is unavailable. Please try again.");
      setBusy(false);
    }
  }

  async function sendResetLink() {
    setError("");
    setMessage("");
    if (!configured) {
      setError("Sign in is not configured yet. Please try again later.");
      return;
    }
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    setBusy(true);
    try {
      const { error: resetError } = await getSupabaseBrowserClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=%2Fauth%3Freset%3D1`,
      });
      if (resetError) throw resetError;
      setMessage("If there’s an account for that address, a password reset link is on its way.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t send a reset link. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const { error: signoutError } = await getSupabaseBrowserClient().auth.signOut();
      if (signoutError) throw signoutError;
      navigate("/", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t sign you out.");
      setBusy(false);
    }
  }

  const heading = mode === "reset" ? "Choose a new password." : mode === "signup" ? "Make room for your next move." : "Welcome back.";

  return (
    <main className="site-shell auth-page">
      <header className="topbar page-wrap">
        <Link to="/" className="brand" aria-label="Resume Reviewer home"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link>
      </header>
      <section className="auth-layout page-wrap" aria-labelledby="auth-heading">
        <div className="auth-intro">
          <p className="eyebrow"><span className="eyebrow-rule" /> YOUR STORY, IN FOCUS</p>
          <h1 id="auth-heading">{currentEmail ? "Your next step, saved." : heading}</h1>
          <p>{currentEmail ? "You’re signed in. Continue with your review or sign out of this browser." : "Create an account or sign in to keep your access connected to you."}</p>
          <div className="auth-promise"><span>01</span><p>Your résumé stays in this browser session.<br />Your account handles sign-in securely.</p></div>
          <div className="auth-visual" aria-hidden="true">
            <span className="auth-visual-orbit auth-visual-orbit-a" />
            <span className="auth-visual-orbit auth-visual-orbit-b" />
            <article className="auth-visual-file">
              <span>CASE FILE / YOUR NEXT MOVE</span>
              <b>Keep your voice.<br /><em>Sharpen your story.</em></b>
              <small>CLARITY · EVIDENCE · DIRECTION</small>
              <i>✳</i>
            </article>
            <span className="auth-visual-caption">REVIEW / PERSONAL SESSION</span>
          </div>
        </div>
        <div className="auth-panel">
          {currentEmail ? <>
            <p className="eyebrow">YOUR ACCOUNT</p>
            <h2>{currentEmail}</h2>
            <p className="auth-description">Your account access is ready. Review history stays in this browser session unless you choose to save it elsewhere.</p>
            <div className="auth-actions"><Link className="button button-primary" to="/review">Continue to review <span aria-hidden="true">↗</span></Link><button className="button button-secondary" type="button" onClick={signOut} disabled={busy}>{busy ? "Signing out…" : "Sign out"}</button></div>
          </> : mode === "reset" ? <>
            <p className="eyebrow">ACCOUNT RECOVERY</p>
            <h2>Set a new password</h2>
            <form onSubmit={handleSubmit}>
              <label className="field"><span>New password</span><input autoComplete="new-password" type="password" minLength={10} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
            </form>
          </> : <>
            <p className="eyebrow">{mode === "signup" ? "A FRESH START" : "YOUR ACCOUNT"}</p>
            <h2>{mode === "signup" ? "Create your account" : "Sign in to continue"}</h2>
            <button className="button button-secondary auth-google" type="button" onClick={signInWithGoogle} disabled={busy}><GoogleMark /> Continue with Google</button>
            <div className="auth-divider"><span>or use email</span></div>
            <form onSubmit={handleSubmit}>
              <label className="field"><span>Email address</span><input autoComplete="email" type="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
              <label className="field"><span>Password</span><input autoComplete={mode === "signup" ? "new-password" : "current-password"} type="password" minLength={mode === "signup" ? 10 : 1} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}<span aria-hidden="true">↗</span></button>
            </form>
            {mode === "signin" && <button className="text-button auth-reset" type="button" onClick={sendResetLink} disabled={busy}>Forgot your password?</button>}
            <p className="auth-switch">{mode === "signup" ? "Already have an account?" : "New to Resume Reviewer?"} <button type="button" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setError(""); setMessage(""); }}>{mode === "signup" ? "Sign in" : "Create an account"}</button></p>
          </>}
          <p className="form-error" role="alert">{error || (callbackFailed ? "We couldn’t finish sign in. Please try again." : "")}</p>
          <p className="auth-status" role="status">{message}</p>
          <p className="auth-legal">By continuing, you agree to use Resume Reviewer for career guidance. Reviews are not hiring predictions.</p>
        </div>
      </section>
      <footer className="site-footer page-wrap"><Link to="/" className="brand"><span className="brand-mark">r.</span><span>Resume Reviewer</span></Link><span>Keep your voice. Sharpen your story.</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="google-mark"><path fill="#4285F4" d="M21.35 12.2c0-.68-.06-1.33-.18-1.96H12v3.7h5.23a4.47 4.47 0 0 1-1.94 2.94v2.4h3.14c1.84-1.7 2.92-4.2 2.92-7.08Z"/><path fill="#34A853" d="M12 21c2.63 0 4.83-.87 6.44-2.36l-3.14-2.4c-.87.58-1.98.93-3.3.93-2.53 0-4.67-1.71-5.44-4.02H3.31v2.48A9.72 9.72 0 0 0 12 21Z"/><path fill="#FBBC05" d="M6.56 13.15a5.84 5.84 0 0 1 0-3.72V6.95H3.31a9.72 9.72 0 0 0 0 8.68l3.25-2.48Z"/><path fill="#EA4335" d="M12 5.42c1.43 0 2.72.49 3.74 1.47l2.8-2.8C16.83 2.53 14.63 1.5 12 1.5a9.72 9.72 0 0 0-8.69 5.45l3.25 2.48C7.33 7.13 9.47 5.42 12 5.42Z"/></svg>;
}
