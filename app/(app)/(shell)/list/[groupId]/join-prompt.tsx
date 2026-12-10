"use client";

import { useEffect, useRef, useState } from "react";
import { JoinPromptCard } from "@/components/domain/join-prompt-card";
import { track } from "@/lib/events/client";
import { dismissJoinPrompt } from "@/lib/good-words/actions";
import { useAdd } from "../../add-provider";

// The first-good-word prompt (PRD F5.7, DS 5.2): a small inline card at the
// end of the list, not a modal. It appears once you've looked around (you
// scrolled to the end, or 20 seconds passed), and doesn't come back for this
// group once dismissed or used.

const DELAY_MS = 20_000;

export function JoinPrompt({ groupId }: { groupId: string }) {
  const { addLink } = useAdd();
  const [shown, setShown] = useState(false);
  const [gone, setGone] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shown) return;
    const timer = setTimeout(() => setShown(true), DELAY_MS);
    // Only a real scroll counts: a short list that's all on screen waits for the timer.
    const onScroll = () => {
      const top = sentinel.current?.getBoundingClientRect().top;
      if (top !== undefined && top <= window.innerHeight) setShown(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [shown]);

  // Measured once when it appears, then used or dismissed (PRD 11.2, H2).
  useEffect(() => {
    if (shown) track("first_good_word_prompt", { action: "shown" });
  }, [shown]);

  function finish() {
    setGone(true);
    void dismissJoinPrompt(groupId);
  }

  if (gone) return null;
  const link = addLink({ source: "join_prompt", entryPoint: "join_prompt" });
  return (
    <div ref={sentinel}>
      {shown && (
        <JoinPromptCard
          add={{
            ...link,
            onClick: () => {
              link.onClick();
              track("first_good_word_prompt", { action: "used" });
              finish();
            },
          }}
          onDismiss={() => {
            track("first_good_word_prompt", { action: "dismissed" });
            finish();
          }}
        />
      )}
    </div>
  );
}
