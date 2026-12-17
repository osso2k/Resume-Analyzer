import { redirect } from "react-router";
import type { Route } from "./+types/auth.callback";
import { createSupabaseServerClient, isSupabaseConfigured } from "~/lib/supabase.server";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const candidate = url.searchParams.get("next") ?? "/review";
  const destination = candidate.startsWith("/") && !candidate.startsWith("//") ? candidate : "/review";
  if (!isSupabaseConfigured() || !code) return redirect("/auth?error=callback");

  const { supabase, appendAuthCookies } = createSupabaseServerClient(request);
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return redirect("/auth?error=callback", { headers: appendAuthCookies() });
  return redirect(destination, { headers: appendAuthCookies() });
}
