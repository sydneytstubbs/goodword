"use client";

import { t } from "@/lib/messages";
import { Textarea } from "../ui/textarea";
import { Poster } from "./poster";
import type { Title } from "./types";

// The pieces of the Add page for one title (DESIGN-SYSTEM.md 5.4, v3.10.0):
// the title, poster-first, and the optional note. The page puts who sees it
// and its buttons under them; the review deck reuses the note.

export function NoteField({ value, onValueChange }: { value: string; onValueChange: (value: string) => void }) {
  return (
    <Textarea
      label={t("vouch.noteLabel")}
      optional
      placeholder={t("vouch.notePlaceholder")}
      value={value}
      onValueChange={onValueChange}
      maxLength={140}
      enterKeyHint="done"
    />
  );
}

/** The page's heading: the 128px poster beside the title and year, like the photo at the top of a share sheet. */
export function AddTitleHeading({ title, headingLevel = 1 }: { title: Title; /** 1 on the page; lower in /styleguide. */ headingLevel?: 1 | 2 | 3 | 4 }) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div className="flex items-end gap-4">
      <Poster title={title} size="confirm" />
      <div className="flex min-w-0 flex-col gap-1 pb-1">
        <Heading className="line-clamp-3 text-title-l text-default">{title.name}</Heading>
        {title.year && <p className="text-caption text-muted">{title.year}</p>}
      </div>
    </div>
  );
}
