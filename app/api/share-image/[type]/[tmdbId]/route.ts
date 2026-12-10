import { shareImage } from "@/app/_brand/share-image";
import { loadTitle, parseTitleParams } from "@/app/(app)/(shell)/title/[type]/[tmdbId]/title-params";
import { t } from "@/lib/messages";
import { createClient } from "@/lib/supabase/server";
import { posterSrc } from "@/lib/tmdb/images";

// The share image for a title (PRD F16.3, v1.10.0): its poster with
// "Recommended by" and your name. Signed in only, and only ever your own
// name, so it never says anything about anyone else.
export async function GET(_request: Request, { params }: RouteContext<"/api/share-image/[type]/[tmdbId]">) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return new Response(null, { status: 401 });

  const parsed = parseTitleParams(await params);
  if (!parsed) return new Response(null, { status: 404 });
  const result = await loadTitle(parsed.type, parsed.tmdbId);
  if ("failed" in result) return new Response(null, { status: 503 });
  const title = result.title;
  if (!title) return new Response(null, { status: 404 });

  const { data: profile } = await supabase.from("profiles").select("display_name").eq("user_id", userId).maybeSingle();
  const name = profile?.display_name as string | undefined;
  if (!name) return new Response(null, { status: 403 });

  return shareImage({
    posterUrl: title.posterPath ? posterSrc(title.posterPath, 780) : title.posterUrl,
    titleName: title.name,
    recommendedBy: t("shareTitle.recommendedBy"),
    name,
    wordmark: t("wordmark.name"),
  });
}
