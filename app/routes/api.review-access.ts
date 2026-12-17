import type { Route } from "./+types/api.review-access";
import { getReviewAccessSummary, isReviewAccessConfigured } from "~/lib/review-access.server";

export async function loader({ request }: Route.LoaderArgs) {
  if (!isReviewAccessConfigured()) {
    return Response.json({ configured: false }, { headers: { "Cache-Control": "private, no-store" } });
  }
  try {
    const { headers, ...summary } = await getReviewAccessSummary(request);
    headers.set("Cache-Control", "private, no-store");
    return Response.json(summary, { headers });
  } catch {
    return Response.json({ configured: false, error: "We couldn’t load your review allowance." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
