import { ImageResponse } from "next/og";
import { brand, instrumentSerif, Monogram } from "./monogram";

// The share image (PRD F16.3, DS 4.2.2, v1.10.0): a title's poster with
// "Recommended by" and the sharer's name under it, and the wordmark. 4:5, so
// it fills a phone's share preview and a feed without cropping. Only the
// sharer's own name: a friend's note or name never leaves Good Word.

export const SHARE_IMAGE_SIZE = { width: 1080, height: 1350 };
const POSTER = { width: 600, height: 900 };

export async function shareImage({
  posterUrl,
  titleName,
  recommendedBy,
  name,
  wordmark,
}: {
  /** The poster at about 780px wide, or none for a title without one. */
  posterUrl?: string;
  titleName: string;
  /** "Recommended by" */
  recommendedBy: string;
  /** The sharer's display name. */
  name: string;
  /** "Good Word" */
  wordmark: string;
}): Promise<ImageResponse> {
  const serif = { fontFamily: "Instrument Serif", color: brand.ink };
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: brand.paper,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "72px 80px 64px",
        }}
      >
        {posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/og draws plain img elements
          <img src={posterUrl} alt="" width={POSTER.width} height={POSTER.height} style={{ borderRadius: 16, objectFit: "cover" }} />
        ) : (
          // A typographic stand-in, like the app's poster fallback (DS 4.2.1).
          <div
            style={{
              ...POSTER,
              ...serif,
              display: "flex",
              alignItems: "flex-end",
              padding: 48,
              borderRadius: 16,
              background: brand.ink,
              color: brand.white,
              fontSize: 72,
              lineHeight: 1,
            }}
          >
            {titleName}
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", maxWidth: 920 }}>
          <span style={{ ...serif, fontSize: 44, fontStyle: "italic", color: brand.graphite }}>{recommendedBy}</span>
          <span style={{ ...serif, fontSize: 96, lineHeight: 1, letterSpacing: "-0.02em", textAlign: "center" }}>{name}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Monogram size={40} radius={9} />
          <span style={{ ...serif, fontSize: 40 }}>{wordmark}</span>
        </div>
      </div>
    ),
    {
      ...SHARE_IMAGE_SIZE,
      fonts: await instrumentSerif(),
      // Yours alone (it has your name), so only your browser keeps it.
      headers: { "Cache-Control": "private, max-age=3600" },
    },
  );
}
