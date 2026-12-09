"use client";

import NextLink from "next/link";
import { useId } from "react";
import { plainText } from "@/lib/conversations/body";
import { wordConversationHref } from "@/lib/conversations/paths";
import type { WordConversationPreview } from "@/lib/conversations/types";
import { fullTime, nameList, relativeTime } from "@/lib/format";
import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { Avatar, AvatarStack, type Person } from "../ui/avatar";
import { UnreadDot } from "../ui/badge";
import { GoodWordGroups } from "./rec-card";
import type { GoodWord, Title } from "./types";

// From your friends, on the title page (PRD F16.4, DS 5.7, v3.6.0): every good
// word you can see, yours first, then newest first, each with a Comment link
// to the conversation under it (F16.5); then one row for each of those
// conversations that has comments, opening it. Nothing hints at good words or
// conversations you can't see (F16.6 rule 4), and a spoiler never previews
// (DS 4.2.12).

export type TitlePageGoodWord = GoodWord & { goodWordId: string; conversation?: WordConversationPreview };

type HeadingLevel = 2 | 3 | 4 | 5;

/** "Under Jonah's good word", or "Under your good word". */
function underLabel(g: TitlePageGoodWord, viewerId: string): string {
  return g.person.id === viewerId ? t("title.wordConversationForYours") : t("title.wordConversationFor", { name: g.person.name });
}

/** One good word: who and when, the note, your sharing chips, and Comment. */
function GoodWordRow({ title, goodWord: g, viewerId, now }: { title: Title; goodWord: TitlePageGoodWord; viewerId: string; now?: Date }) {
  const mine = g.person.id === viewerId;
  return (
    <li className="flex gap-3 py-3">
      <Avatar person={g.person} size={32} decorative className="mt-2" />
      <figure className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <figcaption className="flex flex-wrap items-center gap-x-2">
          {mine ? (
            <span className="inline-flex min-h-target items-center text-body-strong text-default">{t("common.you")}</span>
          ) : (
            // Their good words you can see (PRD F8).
            <NextLink
              href={`/people/${g.person.id}`}
              className="inline-flex min-h-target items-center rounded-control text-body-strong text-default underline-offset-4 hover:underline"
            >
              {g.person.name}
            </NextLink>
          )}
          <time dateTime={g.at.toISOString()} title={fullTime(g.at)} className="text-caption text-muted">
            {relativeTime(g.at, now)}
          </time>
        </figcaption>
        {g.note && <blockquote className="text-body text-default break-words">{g.note}</blockquote>}
        {(mine || (g.groups && g.groups.length > 0)) && <GoodWordGroups groups={g.groups ?? []} friends={g.friends} />}
        {/* Only a good word shared with friends has a conversation under it (F16.5). */}
        {g.conversation && (
          <NextLink
            href={wordConversationHref(title, g.goodWordId, { compose: true })}
            className="-ms-2 inline-flex min-h-target items-center gap-2 rounded-control px-2 text-label font-medium text-muted transition duration-fast ease-standard hover:bg-surface-hover hover:text-default"
          >
            <Icon name="comment" size={16} />
            {t("title.comment")}
            <span className="sr-only">, {underLabel(g, viewerId)}</span>
          </NextLink>
        )}
      </figure>
    </li>
  );
}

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
  // A spoiler never previews, even your own (DS 4.2.12).
  const preview = latest && (latest.spoiler ? null : plainText(latest.body));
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
              {preview === null ? (
                <>
                  {nameOf(latest.author)}: <span className="italic">{t("spoiler.preview")}</span>
                </>
              ) : (
                t("title.latestComment", { name: nameOf(latest.author), text: preview ?? "" })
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

export function TitleGoodWords({
  title,
  goodWords,
  viewerId,
  noGoodWords,
  headingLevel = 2,
  now,
}: {
  title: Title;
  /** Yours first, if you have one, then newest first. */
  goodWords: TitlePageGoodWord[];
  viewerId: string;
  /** Shown when nobody you know has vouched for it. */
  noGoodWords: string;
  /** From your friends; Good words and Conversations sit one level below. */
  headingLevel?: HeadingLevel;
  now?: Date;
}) {
  const Heading = `h${headingLevel}` as const;
  const Sub = `h${headingLevel + 1}` as "h3" | "h4" | "h5" | "h6";
  const headingId = useId();
  const wordsId = useId();
  const talkId = useId();
  const others = goodWords.filter((g) => g.person.id !== viewerId);
  // Conversations with comments, the most recently active first.
  const talking = goodWords
    .flatMap((g) => (g.conversation && g.conversation.count > 0 ? [{ g, conversation: g.conversation }] : []))
    .sort((a, b) => (b.conversation.recent.at(-1)?.at.getTime() ?? 0) - (a.conversation.recent.at(-1)?.at.getTime() ?? 0));

  return (
    // Labeled groups, not regions: the styleguide shows two title pages (axe landmark-unique).
    <div role="group" aria-labelledby={headingId} className="flex flex-col gap-5 border-t border-subtle pt-6">
      <Heading id={headingId} className="text-label-caps text-muted">
        {t("title.fromFriends")}
      </Heading>
      <div role="group" aria-labelledby={wordsId} className="flex flex-col">
        <Sub id={wordsId} className="text-heading text-default">
          {t("title.goodWordsHeading")}
        </Sub>
        {others.length === 0 && <p className="pt-2 text-body text-muted">{noGoodWords}</p>}
        {goodWords.length > 0 && (
          <ul className="flex flex-col">
            {goodWords.map((g) => (
              <GoodWordRow key={g.goodWordId} title={title} goodWord={g} viewerId={viewerId} now={now} />
            ))}
          </ul>
        )}
      </div>
      {talking.length > 0 && (
        <div role="group" aria-labelledby={talkId} className="flex flex-col gap-1">
          <Sub id={talkId} className="text-heading text-default">
            {t("title.conversationsHeading")}
          </Sub>
          <ul className="flex flex-col">
            {talking.map(({ g, conversation }) => (
              <ConversationRow key={g.goodWordId} title={title} goodWord={g} conversation={conversation} viewerId={viewerId} now={now} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
