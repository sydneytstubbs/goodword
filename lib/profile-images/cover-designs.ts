import type { MessageKey } from "@/lib/messages";

// Cover designs (PRD F1, v1.13.0): original art anyone can pick for their
// cover instead of a photo. Drawn by `scripts/cover-designs.py` and served
// from `public/covers/`: `<id>.jpg` at cover size (1500 × 500) and
// `<id>-preview.jpg` (480 × 160) for the picker. Picking one copies the JPEG
// into your own folder of the `covers` bucket, like any cover photo, so it
// needs no new data and nothing breaks if a design is later retired.

// Each design and the message naming it, in the order the picker shows them.
const NAMES = {
  "golden-hour": "profile.designGoldenHour",
  "neon-noir": "profile.designNeonNoir",
  "film-strip": "profile.designFilmStrip",
  marquee: "profile.designMarquee",
  velvet: "profile.designVelvet",
  synthwave: "profile.designSynthwave",
  nebula: "profile.designNebula",
  aurora: "profile.designAurora",
  halftone: "profile.designHalftone",
  "riso-waves": "profile.designRisoWaves",
  groovy: "profile.designGroovy",
  terrazzo: "profile.designTerrazzo",
} as const satisfies Record<string, MessageKey>;

export type CoverDesign = keyof typeof NAMES;

export const COVER_DESIGNS = Object.keys(NAMES) as CoverDesign[];

/** The full-size design, ready to upload as a cover. */
export function coverDesignUrl(design: CoverDesign): string {
  return `/covers/${design}.jpg`;
}

/** The small picture shown in the picker. */
export function coverDesignPreviewUrl(design: CoverDesign): string {
  return `/covers/${design}-preview.jpg`;
}

/** The message key for a design's name. */
export function coverDesignLabelKey(design: CoverDesign): MessageKey {
  return NAMES[design];
}
