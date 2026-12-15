"use client";

import NextLink from "next/link";
import { useId, useState } from "react";
import { plainText } from "@/lib/conversations/body";
import { wordConversationHref } from "@/lib/conversations/paths";
import { conversationsEnabled } from "@/lib/flags";
import type { WordConversationPreview } from "@/lib/conversations/types";
import { fullTime, nameList, relativeTime } from "@/lib/format";
import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { Avatar, AvatarStack, type Person } from "../ui/avatar";
import { UnreadDot } from "../ui/badge";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { TextLink } from "../ui/text-link";
import { GoodWordGroups } from "./rec-card";
import type { Title, TitlePageGoodWord } from "./types";

// Good words on the title page (PRD F16.4, DS 5.7, v3.20.0): bite-sized, like
// who liked a photo: "Recommended by You, Mo and 3 others" with their faces,
// the first three as rows (yours first), and See all for everyone in a
// sheet. Earlier (v3.11.0) these were cards, apart from the conversations. Card A, "You recommended this",
// has your note, who sees it, and your conversation; Card B, "Mo also
// recommended this" (or "Mo and 2 others", expandable), has the newest
// friend's. Each shows the poster, the title, and the note on one line. Then
// one row for each conversation that has comments, opening it (F16.5). Nothing hints at good words or
// conversations you can't see (F16.6 rule 4), and a spoiler never previews
// (DS 4.2.12).

type HeadingLevel = 2 | 3 | 4 | 5;

/** "Under Jonah's good word", or "Under your good word". */
function underLabel(g: TitlePageGoodWord, viewerId: string): string {
  return g.person.id === viewerId ? t("title.wordConversationForYours") : t("title.wordConversationFor", { name: g.person.name });
}

/** The way into a good word's conversation, with how many comments it has. */
function ConversationLink({ title, goodWord: g, label }: { title: Title; goodWord: TitlePageGoodWord; label: string }) {
  // Only a saved good word shared with friends has a conversation under it (F16.5),
  // and only while conversations are on (PRD v1.14.0).
  if (!conversationsEnabled || !g.conversation || g.goodWordId === "pending") return null;
  const count = g.conversation.count;
  return (
    <TextLink href={wordConversationHref(title, g.goodWordId, count === 0 ? { compose: true } : {})} variant="standalone" className="gap-2 self-start">
      <Icon name="comment" size={16} className="shrink-0" />
      {/* One run of text, so a long name wraps with its count instead of splitting into columns. */}
      <span>
        {label}
        {count > 0 && <span className="font-normal text-muted"> · {t("title.comments", { count })}</span>}
      </span>
    </TextLink>
  );
}

/** "For Priya and Mo" on yours, "For you" on someone else's (PRD F4.1, v1.18.0). */
function ForLine({ goodWord: g, viewerId }: { goodWord: TitlePageGoodWord; viewerId: string }) {
  if (!g.recipients || g.recipients.length === 0) return null;
  const forYou = g.person.id !== viewerId;
  return (
    <span className="inline-flex items-center gap-1 text-caption font-semibold text-action-text">
      <Icon name="friends" size={16} />
      {forYou ? t("recommendTo.forYou") : t("recommendTo.forPeople", { names: nameList(g.recipients.map((p) => p.name)) })}
    </span>
  );
}

/**
 * One good word as a row (DS 5.7, v3.20.0): avatar and name (each opens
 * their profile), when, the note, and who it's for. `full` shows the whole
 * note (the sheet); otherwise one line.
 */
function GoodWordRow({ title, goodWord: g, viewer, full = false, now }: { title: Title; goodWord: TitlePageGoodWord; viewer: Person; full?: boolean; now?: Date }) {
  const isYou = g.person.id === viewer.id;
  const href = isYou ? "/you" : `/people/${g.person.id}`;
  return (
    <li className="flex gap-3 py-2">
      <NextLink href={href} tabIndex={-1} aria-hidden="true" className="shrink-0 rounded-pill">
        <Avatar person={isYou ? viewer : g.person} size={40} decorative />
      </NextLink>
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <NextLink href={href} className="rounded-control text-body-strong text-default underline-offset-4 hover:underline">
            {isYou ? t("common.you") : g.person.name}
          </NextLink>
          <time dateTime={g.at.toISOString()} title={fullTime(g.at)} className="text-caption text-muted">
            {relativeTime(g.at, now)}
          </time>
        </span>
        {g.note ? (
          <p className={full ? "text-body text-default break-words" : "line-clamp-1 text-body text-default break-all"} title={full ? undefined : g.note}>
            {g.note}
          </p>
        ) : (
          <span className="text-body text-muted">{t("title.noNote")}</span>
        )}
        <ForLine goodWord={g} viewerId={viewer.id} />
        {g.groups && g.groups.length > 0 && <GoodWordGroups groups={g.groups} friends={g.friends} />}
        {full && <ConversationLink title={title} goodWord={g} label={isYou ? t("title.openYourConversation") : t("title.openTheirConversation", { name: g.person.name })} />}
      </div>
    </li>
  );
}

/** How many good words show before See all (v3.20.0). */
const PREVIEW_COUNT = 3;

/** One conversation with comments: who's in it, the latest comment, and when. The row opens it. */
function ConversationRow({
  title,
  goodWord: g,
  conversation,
  viewerId,
  now,
}: {
  title: Title;
  goodWord: TitlePageGoodWord;
  conversation: WordConversationPreview;
  viewerId: string;
  now?: Date;
}) {
  const latest = conversation.recent.at(-1);
  // The good word's author, then the latest commenters, newest first, each once.
  const people: Person[] = [];
  for (const person of [g.person, ...[...conversation.recent].reverse().map((c) => c.author)]) {
    if (!people.some((p) => p.id === person.id)) people.push(person);
  }
  const nameOf = (person: Person) => (person.id === viewerId ? t("common.you") : person.name);
  return (
    <li>
      <NextLink
        href={wordConversationHref(title, g.goodWordId)}
        className="-mx-2 flex min-h-18 items-center gap-3 rounded-control px-2 py-2 transition duration-fast ease-standard hover:bg-surface-hover"
      >
        <span aria-hidden="true" className="flex w-20 shrink-0">
          <AvatarStack people={people} size={32} max={3} ring="surface" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body-strong text-default">{nameList(people.map(nameOf))}</span>
          {latest && (
            <span className="truncate text-caption text-muted">
              {/* A spoiler never previews, even your own (DS 4.2.12). */}
              {latest.spoiler ? (
                <>
                  {nameOf(latest.author)}: <span className="italic">{t("spoiler.preview")}</span>
                </>
              ) : (
                t("title.latestComment", { name: nameOf(latest.author), text: plainText(latest.body) })
              )}
            </span>
          )}
          <span className="sr-only">, {underLabel(g, viewerId)}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {conversation.unseen && <UnreadDot size={6} label={t("title.unseenComments")} />}
          {latest && (
            <time dateTime={latest.at.toISOString()} title={fullTime(latest.at)} className="text-caption text-muted">
              {relativeTime(latest.at, now)}
            </time>
          )}
        </span>
      </NextLink>
    </li>
  );
}

/** "Recommended by You, Mo and 3 others" (v3.20.0). */
function recommendedBy(goodWords: TitlePageGoodWord[], viewerId: string): string {
  const names = goodWords.map((g) => (g.person.id === viewerId ? t("common.you") : g.person.name));
  if (names.length <= 2) return t("title.recommendedByFew", { names: nameList(names) });
  return t("title.recommendedByMany", { a: names[0], b: names[1], count: names.length - 2 });
}

export function TitleGoodWords({
  title,
  goodWords,
  viewer,
  headingLevel = 2,
  now,
}: {
  title: Title;
  /** Yours first, if you have one, then newest first. */
  goodWords: TitlePageGoodWord[];
  viewer: Person;
  /** The section's level; the cards and Conversations sit one level below. */
  headingLevel?: HeadingLevel;
  now?: Date;
}) {
  const Heading = `h${headingLevel}` as const;
  const Sub = `h${headingLevel + 1}` as "h3" | "h4" | "h5" | "h6";
  const headingId = useId();
  const talkId = useId();
  const [allOpen, setAllOpen] = useState(false);
  const own = goodWords.find((g) => g.person.id === viewer.id) ?? null;
  const others = goodWords.filter((g) => g.person.id !== viewer.id);
  // Conversations with comments, the most recently active first.
  const talking = (conversationsEnabled ? goodWords : [])
    .flatMap((g) => (g.conversation && g.conversation.count > 0 ? [{ g, conversation: g.conversation }] : []))
    .sort((a, b) => (b.conversation.recent.at(-1)?.at.getTime() ?? 0) - (a.conversation.recent.at(-1)?.at.getTime() ?? 0));

  return (
    <div className="flex flex-col gap-10 border-t border-subtle pt-6">
      {/* Who recommended it: a sunken panel of cards, apart from the conversations below (DS 5.7, v3.11.0). */}
      {/* Labeled groups, not regions: the styleguide shows two title pages (axe landmark-unique). */}
      <div role="group" aria-labelledby={headingId} className="flex flex-col gap-3 rounded-card bg-surface-raised p-3 shadow-sm md:p-4">
        <Heading id={headingId} className="flex items-center gap-2 px-1 text-label-caps text-muted">
          {t("title.goodWordsHeading")}
        </Heading>
        {goodWords.length > 0 && (
          <>
            <p className="flex items-center gap-3 px-1">
              <AvatarStack people={goodWords.map((g) => (g.person.id === viewer.id ? viewer : g.person))} size={24} max={3} ring="surface-raised" />
              <span className="min-w-0 flex-1 text-body text-default">{recommendedBy(goodWords, viewer.id)}</span>
            </p>
            <ul className="flex flex-col divide-y divide-subtle">
              {goodWords.slice(0, PREVIEW_COUNT).map((g) => (
                <GoodWordRow key={g.goodWordId} title={title} goodWord={g} viewer={viewer} now={now} />
              ))}
            </ul>
            {goodWords.length > PREVIEW_COUNT && (
              <Button variant="secondary" size="sm" onClick={() => setAllOpen(true)} className="self-start" aria-haspopup="dialog">
                {t("title.seeAllGoodWords", { count: goodWords.length })}
              </Button>
            )}
          </>
        )}
        {others.length === 0 && (
          <p className="px-1 pb-1 text-body text-muted">{own ? t("title.noFriendsYet") : t("titleDetail.noGoodWordsFriends")}</p>
        )}
        <Sheet open={allOpen} onClose={() => setAllOpen(false)} title={t("title.goodWordsHeading")} tall={goodWords.length > 6}>
          <ul className="flex flex-col divide-y divide-subtle">
            {goodWords.map((g) => (
              <GoodWordRow key={g.goodWordId} title={title} goodWord={g} viewer={viewer} now={now} full />
            ))}
          </ul>
        </Sheet>
      </div>
      {talking.length > 0 && (
        <div role="group" aria-labelledby={talkId} className="flex flex-col gap-1">
          <Sub id={talkId} className="text-label-caps text-muted">
            {t("title.conversationsHeading")}
          </Sub>
          <ul className="flex flex-col">
            {talking.map(({ g, conversation }) => (
              <ConversationRow key={g.goodWordId} title={title} goodWord={g} conversation={conversation} viewerId={viewer.id} now={now} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
