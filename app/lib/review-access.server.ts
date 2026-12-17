import { createHmac, createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "~/lib/supabase.server";

const GUEST_COOKIE = "rr_guest";
const GUEST_COOKIE_AGE = 60 * 60 * 24 * 365;

export type ReviewClaim = {
  allowed: boolean;
  reason: string;
  reviewId: string | null;
  headers: Headers;
};

export type ReviewAccessSummary = {
  configured: true;
  signedIn: boolean;
  freeReviewsRemaining: number;
  guestReviewsRemaining: number | null;
  paidAccess: boolean;
  dailyReviewAvailable: boolean;
  headers: Headers;
};

export function isReviewAccessConfigured() {
  return Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
      (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY) &&
      process.env.SUPABASE_SECRET_KEY &&
      process.env.GUEST_TOKEN_SECRET &&
      process.env.IP_HASH_SECRET,
  );
}

function signGuestId(id: string, secret: string) {
  return createHmac("sha256", secret).update(id).digest("base64url");
}

function readCookie(request: Request, name: string) {
  const cookies = request.headers.get("Cookie") ?? "";
  for (const part of cookies.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

function guestIdentity(request: Request) {
  const secret = process.env.GUEST_TOKEN_SECRET;
  if (!secret) throw new Error("Guest access is not configured.");
  const value = readCookie(request, GUEST_COOKIE);
  if (value) {
    const [id, signature] = value.split(".");
    if (id && signature) {
      const expected = signGuestId(id, secret);
      const actualBuffer = Buffer.from(signature);
      const expectedBuffer = Buffer.from(expected);
      if (actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer)) {
        return { id, cookie: null };
      }
    }
  }
  const id = randomUUID();
  const signature = signGuestId(id, secret);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return {
    id,
    cookie: `${GUEST_COOKIE}=${encodeURIComponent(`${id}.${signature}`)}; Path=/; Max-Age=${GUEST_COOKIE_AGE}; HttpOnly; SameSite=Lax${secure}`,
  };
}

function clientIp(request: Request) {
  // On Vercel, this header is set by the trusted proxy; elsewhere require explicit proxy trust.
  const trustedProxy = process.env.VERCEL === "1" || process.env.TRUST_PROXY_IP_HEADER === "true";
  if (!trustedProxy) return null;
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}

function hashIp(ip: string | null) {
  if (!ip) return null;
  const secret = process.env.IP_HASH_SECRET;
  if (!secret) return null;
  return createHash("sha256").update(`${secret}:${ip}`).digest("hex");
}

export async function claimReview(request: Request): Promise<ReviewClaim> {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secretKey) throw new Error("Review access is not configured.");

  const { supabase, headers, appendAuthCookies } = createSupabaseServerClient(request);
  const { data: { user } } = await supabase.auth.getUser();
  const guest = user ? null : guestIdentity(request);
  if (guest?.cookie) headers.append("Set-Cookie", guest.cookie);

  const admin = createClient(url, secretKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.rpc("claim_review", {
    p_user_id: user?.id ?? null,
    p_guest_id: guest?.id ?? null,
    p_ip_hash: hashIp(clientIp(request)),
  }).single();
  if (error) throw new Error("Could not check review access.");
  const row = data as { allowed: boolean; reason: string; review_id: string | null };
  appendAuthCookies();
  return { allowed: row.allowed, reason: row.reason, reviewId: row.review_id, headers };
}

export async function getReviewAccessSummary(request: Request): Promise<ReviewAccessSummary> {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secretKey) throw new Error("Review access is not configured.");

  const { supabase, headers, appendAuthCookies } = createSupabaseServerClient(request);
  const { data: { user } } = await supabase.auth.getUser();
  const admin = createClient(url, secretKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  if (user) {
    const [{ data: entitlement, error: entitlementError }, { count: usedToday, error: usageError }] = await Promise.all([
      admin.from("review_entitlements").select("access_type, free_reviews_remaining, subscription_status, subscription_current_period_end").eq("user_id", user.id).maybeSingle(),
      admin.from("review_usage").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", today.toISOString()).neq("status", "failed"),
    ]);
    if (entitlementError || usageError || !entitlement) throw new Error("Could not read account review access.");
    const paidAccess = entitlement.access_type === "lifetime" || (
      entitlement.access_type === "subscription" && entitlement.subscription_status === "active" &&
      Boolean(entitlement.subscription_current_period_end && new Date(entitlement.subscription_current_period_end) > new Date())
    );
    appendAuthCookies();
    return {
      configured: true,
      signedIn: true,
      freeReviewsRemaining: paidAccess ? 0 : Math.max(0, Number(entitlement.free_reviews_remaining) || 0),
      guestReviewsRemaining: null,
      paidAccess,
      dailyReviewAvailable: !paidAccess || (usedToday ?? 0) === 0,
      headers,
    };
  }

  const guest = guestIdentity(request);
  if (guest.cookie) headers.append("Set-Cookie", guest.cookie);
  const guestQuery = admin.from("review_usage").select("id", { count: "exact", head: true }).eq("guest_id", guest.id).neq("status", "failed");
  const guestUsage = await guestQuery;
  if (guestUsage.error) throw new Error("Could not read guest review access.");
  let guestReviewsRemaining = Math.max(0, 1 - (guestUsage.count ?? 0));
  const ipHash = hashIp(clientIp(request));
  if (ipHash) {
    const { count, error } = await admin.from("review_usage").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).is("user_id", null).neq("status", "failed").gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
    if (error) throw new Error("Could not read guest network allowance.");
    if ((count ?? 0) >= 3) guestReviewsRemaining = 0;
  }
  appendAuthCookies();
  return { configured: true, signedIn: false, freeReviewsRemaining: 0, guestReviewsRemaining, paidAccess: false, dailyReviewAvailable: false, headers };
}

export async function finishReview(reviewId: string, success: boolean) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) throw new Error("Review access is not configured.");
  const admin = createClient(url, secretKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error } = await admin.rpc(success ? "complete_review" : "release_review", { p_review_id: reviewId });
  if (error) throw new Error("Could not save review usage.");
}
