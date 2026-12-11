"use client";

import { useEffect, useRef, useState } from "react";
import { conversationsEnabled } from "@/lib/flags";
import { t } from "@/lib/messages";
import { Icon, type IconName } from "../icon";
import { Button } from "../ui/button";
import { ButtonLink } from "../ui/button-link";
import { Sheet } from "../ui/sheet";

// The first-run tour (PRD F10, DS 5.2, v3.11.0): four short cards in a sheet,
// one idea each, in the order a new person meets them. No pictures of the
// app (they go stale), just the one icon each idea already has in the app.
// Skip, the close button, Esc, and a swipe down all end it; the last card
// leads into Add.

const STEPS: Array<{ icon: IconName; key: "add" | "goodWord" | "friends" | "wantToWatch" }> = [
  { icon: "add", key: "add" },
  { icon: "comment", key: "goodWord" },
  { icon: "friends", key: "friends" },
  { icon: "wantToWatch", key: "wantToWatch" },
];

export type TourSheetProps = {
  open: boolean;
  /** Skipped, closed, or finished: it won't open by itself again. */
  onDone: () => void;
  /** The last card's Add link. */
  addHref: string;
  onAdd?: () => void;
};

export function TourSheet({ open, onDone, addHref, onAdd }: TourSheetProps) {
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  // Each new card takes focus, so a keyboard or screen reader starts there,
  // and focus isn't lost when the last card swaps the buttons.
  useEffect(() => {
    if (step > 0) heading.current?.focus();
  }, [step]);
  const last = step === STEPS.length - 1;
  const { icon, key } = STEPS[step];

  return (
    <Sheet
      open={open}
      onClose={onDone}
      title={t("tour.title")}
      footer={
        <div className="flex flex-col-reverse gap-3 md:flex-row md:justify-end">
          {last ? (
            <>
              <Button variant="ghost" onClick={onDone}>
                {t("tour.lookAround")}
              </Button>
              <ButtonLink href={addHref} onClick={onAdd} variant="primary" size="lg" icon="add">
                {t("vouch.put")}
              </ButtonLink>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={onDone}>
                {t("tour.skip")}
              </Button>
              <Button variant="primary" size="lg" onClick={() => setStep(step + 1)}>
                {t("tour.next")}
              </Button>
            </>
          )}
        </div>
      }
    >
            <section aria-labelledby="tour-step" className="flex flex-col items-start gap-4 pb-2">
        <p className="text-label text-muted">{t("tour.progress", { step: step + 1, count: STEPS.length })}</p>
        <span aria-hidden="true" className="grid size-14 place-items-center rounded-pill bg-action-wash text-action-text">
          <Icon name={icon} size={24} />
        </span>
        {/* Focus starts here, so the card is read first and Close's tooltip stays hidden. */}
        <h3 ref={heading} id="tour-step" tabIndex={-1} data-autofocus className="text-display-m text-default">
          {t(`tour.${key}Title`)}
        </h3>
        <p className="text-body text-muted">
          {/* Without conversations, Bring your friends doesn't promise you can talk about good words (PRD v1.14.0). */}
          {key === "friends" && !conversationsEnabled ? t("tour.friendsBodyQuiet") : t(`tour.${key}Body`)}
        </p>
        <ol aria-hidden="true" className="flex gap-2 pt-2">
          {STEPS.map((s, i) => (
            <li key={s.key} className={`h-2 rounded-pill transition-all duration-fast ease-standard ${i === step ? "w-6 bg-action" : "w-2 bg-strong"}`} />
          ))}
        </ol>
      </section>
    </Sheet>
  );
}
