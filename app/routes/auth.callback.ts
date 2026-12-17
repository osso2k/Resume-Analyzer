import { redirect } from "react-router";
import type { Route } from "./+types/auth.callback";
import { createSupabaseServerClient, isSupabaseConfigured } from "~/lib/supabase.server";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const candidate = url.searchParams.get("next") ?? "/review";
  let destination = "/review";
  try {
    const target = new URL(candidate, url.origin);
    if (candidate.startsWith("/") && target.origin === url.origin) {
      destination = `${target.pathname}${target.search}${target.hash}`;
    }
  } catch {
    // Invalid redirect targets fall back to the review page.
  }
  if (!isSupabaseConfigured() || !code) return redirect("/auth?error=callback");

  const { supabase, appendAuthCookies } = createSupabaseServerClient(request);
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return redirect("/auth?error=callback", { headers: appendAuthCookies() });
  return redirect(destination, { headers: appendAuthCookies() });
}
