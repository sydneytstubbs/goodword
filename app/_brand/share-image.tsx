import { ImageResponse } from "next/og";
import { brand, instrumentSerif, Monogram } from "./monogram";

// The share image (PRD F16.3, DS 4.2.2, v1.11.0): the title's poster, edge to
// edge, with one small tag on its bottom-right corner: "Recommended by" and
// the sharer's name. 2:3 at TMDB's w780 size, so the poster is neither
// cropped nor scaled up. Only the sharer's own name: a friend's note or name
// never leaves Good Word.

export const SHARE_IMAGE_SIZE = { width: 780, height: 1170 };

// Messages shows a picture at about a third of this width, so the tag's
// words are set at 34px to land near 12pt in the recipient's conversation.
const TAG_TEXT = 34;
const POSTER_TIMEOUT_MS = 5000;
// The tag stays small: a long name is cut with an ellipsis, so it never runs off the picture.
const NAME_MAX = 24;
const shortName = (name: string) => {
  const chars = [...name.trim()];
  return chars.length > NAME_MAX ? `${chars.slice(0, NAME_MAX - 1).join("").trimEnd()}…` : chars.join("");
};

/**
 * The poster as a data URL, or null when it can't be fetched in time. Fetched
 * here, not by the renderer, so a slow or missing poster falls back to the
 * typographic stand-in instead of failing the whole picture.
 */
async function posterData(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(POSTER_TIMEOUT_MS) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/")) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function shareImage({
  posterUrl,
  titleName,
  recommendedBy,
  name,
}: {
  /** The poster at 780px wide, or none for a title without one. */
  posterUrl?: string;
  titleName: string;
  /** "Recommended by" */
  recommendedBy: string;
  /** The sharer's display name. */
  name: string;
}): Promise<ImageResponse> {
  const [poster, fonts] = await Promise.all([posterUrl ? posterData(posterUrl) : null, instrumentSerif()]);
  const serif = { fontFamily: "Instrument Serif" };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: brand.ink }}>
        {poster ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/og draws plain img elements
          <img src={poster} alt="" width={SHARE_IMAGE_SIZE.width} height={SHARE_IMAGE_SIZE.height} style={{ objectFit: "cover" }} />
        ) : (
          // No poster, or it didn't load: the app's typographic stand-in (DS 4.2.1).
          <div
            style={{
              ...serif,
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "flex-end",
              padding: "64px 56px 160px",
              color: brand.white,
              fontSize: 88,
              lineHeight: 1,
              letterSpacing: "-0.02em",
            }}
          >
            {titleName}
          </div>
        )}
        {/* The tag: small, on paper so it reads on any artwork, in the bottom-right corner. */}
        <div
          style={{
            position: "absolute",
            right: 28,
            bottom: 28,
            maxWidth: 724,
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "10px 26px 10px 10px",
            borderRadius: 20,
            background: brand.paper,
            boxShadow: "0 4px 16px rgba(10, 10, 10, 0.24)",
          }}
        >
          <Monogram size={52} radius={12} />
          <span style={{ ...serif, display: "flex", gap: 10, fontSize: TAG_TEXT, lineHeight: 1.1, color: brand.ink }}>
            <span style={{ fontStyle: "italic", color: brand.graphite, flexShrink: 0 }}>{recommendedBy}</span>
            <span style={{ whiteSpace: "nowrap" }}>{shortName(name)}</span>
          </span>
        </div>
      </div>
    ),
    {
      ...SHARE_IMAGE_SIZE,
      fonts,
      // Yours alone (it has your name), so only your browser keeps it.
      headers: { "Cache-Control": "private, max-age=3600" },
    },
  );
}
