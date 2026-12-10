"use client";

import { t } from "@/lib/messages";
import { ButtonLink } from "../ui/button-link";
import type { AddLinkProps } from "./app-bars";
import { IconButton } from "../ui/icon-button";

// The first-good-word prompt's card (PRD F5.7, DS 5.2): small and inline, never a modal.
// Its action goes to the Add page (PRD F4), so it's a link.
export function JoinPromptCard({ add, onDismiss }: { add: AddLinkProps; onDismiss: () => void }) {
  return (
    <aside
      aria-label={t("list.joinPrompt")}
      className="relative flex flex-col items-start gap-4 rounded-card border border-subtle bg-surface-raised p-5 shadow-sm fc-edge motion-ok:animate-rise"
    >
      {/* Room on the right for Close; the button below gets the card's full width, so its long label fits at 360px. */}
      <p className="pe-12 text-heading text-default">{t("list.joinPrompt")}</p>
      <ButtonLink {...add} variant="primary">
        {t("vouch.put")}
      </ButtonLink>
      <div className="absolute top-2 end-2">
        <IconButton icon="close" label={t("common.close")} tone="muted" onClick={onDismiss} />
      </div>
    </aside>
  );
}
