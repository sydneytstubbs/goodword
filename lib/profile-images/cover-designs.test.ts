import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { t } from "@/lib/messages";
import { COVER_DESIGNS, coverDesignLabelKey, coverDesignPreviewUrl, coverDesignUrl } from "./cover-designs";

describe("cover designs", () => {
  it.each(COVER_DESIGNS)("%s has both pictures and a name", (design) => {
    expect(existsSync(join("public", coverDesignUrl(design)))).toBe(true);
    expect(existsSync(join("public", coverDesignPreviewUrl(design)))).toBe(true);
    expect(t(coverDesignLabelKey(design))).not.toContain("profile.");
  });
});
