import type { ReactNode } from "react";
import { Wordmark } from "./wordmark";

/** A page outside the app's shell (sign-in, welcome, invites, unsubscribe): the wordmark over one centered column. */
export function StandalonePage({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-reading flex-col gap-8 px-4 py-12 md:justify-center">
      <Wordmark />
      {children}
    </main>
  );
}
