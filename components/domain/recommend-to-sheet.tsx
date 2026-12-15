"use client";

import { useState } from "react";
import { t } from "@/lib/messages";
import { matchesQuery } from "@/lib/home/search";
import { Icon } from "../icon";
import { Avatar } from "../ui/avatar";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Sheet } from "../ui/sheet";
import { TextField } from "../ui/text-field";
import type { Person } from "./types";

// Recommend to (PRD F4.1, DS 4.2.22, v1.18.0): after you put in a good word
// shared with friends, pick friends it's especially for. Only you and each
// of them see who it's for. Skippable: Not now leaves it for everyone alike.

/** Past this many friends, the list gets a search field. */
const SEARCH_AT = 8;

export function RecommendToSheet({
  open,
  titleName,
  friends,
  initial = [],
  editing = false,
  onDone,
  onSkip,
}: {
  open: boolean;
  titleName: string;
  /** Your friends, by name. */
  friends: Person[];
  /** Who it's for already. */
  initial?: string[];
  /** Changing who an existing good word is for: Save, not Send. */
  editing?: boolean;
  onDone: (ids: string[]) => void;
  /** Not now, or closing the sheet. */
  onSkip: () => void;
}) {
  const [picked, setPicked] = useState<string[]>(initial);
  const [query, setQuery] = useState("");
  const shown = query.trim() ? friends.filter((f) => matchesQuery(f.name, query)) : friends;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <Sheet
      open={open}
      onClose={onSkip}
      title={t("recommendTo.title")}
      tall={friends.length > SEARCH_AT}
      footer={
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="lg" onClick={onSkip}>
            {editing ? t("common.cancel") : t("recommendTo.notNow")}
          </Button>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={!editing && picked.length === 0}
            onClick={() => onDone(picked)}
          >
            {editing ? t("recommendTo.save") : picked.length === 0 ? t("recommendTo.send") : t("recommendTo.sendTo", { count: picked.length })}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <p tabIndex={-1} data-autofocus className="text-body text-muted">
          {t("recommendTo.body", { title: titleName })}
        </p>
        {friends.length > SEARCH_AT && (
          <TextField
            label={t("friends.search")}
            hideLabel
            type="search"
            inputMode="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={t("friends.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            leading={<Icon name="search" size={20} />}
          />
        )}
        <fieldset className="flex flex-col">
          <legend className="sr-only">{t("recommendTo.legend", { title: titleName })}</legend>
          {shown.map((friend) => (
            <Checkbox
              key={friend.id}
              checked={picked.includes(friend.id)}
              onChange={() => toggle(friend.id)}
              leading={<Avatar person={friend} size={40} decorative />}
              label={friend.name}
              className="min-h-14 py-1"
            />
          ))}
          {shown.length === 0 && <p className="py-4 text-body text-muted">{t("friends.noMatch", { query: query.trim() })}</p>}
        </fieldset>
        <p className="text-caption text-muted">{t("recommendTo.privacy")}</p>
      </div>
    </Sheet>
  );
}
