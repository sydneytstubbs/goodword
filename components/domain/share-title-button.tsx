"use client";

import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { useToast } from "../ui/toast";
import type { Title } from "./types";

/**
 * Share a title (DS 4.2.2 home, v3.9.0): a round button floating on a Home
 * card's poster. It opens the system share sheet with the title's link, or
 * copies the link where there's no share sheet. Only the title and its link
 * travel: never a friend's note or name, which are theirs to share. Someone
 * without an account signs in first, then lands on the title page.
 */
export function ShareTitleButton({ title, className }: { title: Title; className?: string }) {
  const { showToast } = useToast();

  async function share() {
    if (!title.tmdbId) return;
    const url = `${window.location.origin}/title/${title.type}/${title.tmdbId}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: t("shareTitle.text", { title: title.name }), url });
      } catch {
        // Dismissing the share sheet isn't an error.
      }
      return;
    }
    showToast({ message: (await copyText(url)) ? t("shareTitle.copied") : t("invite.copyFailed") });
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={t("shareTitle.label", { title: title.name })}
      className={cn(
        // 44px, on the poster's own colors, so it reads on any artwork.
        "grid size-11 place-items-center rounded-pill bg-surface-raised text-default shadow-md transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed motion-ok:active:scale-98 fc-edge",
        className,
      )}
    >
      <Icon name="shareOut" size={20} />
    </button>
  );
}
