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
import { TextLink } from "../ui/text-link";
import { PersonLink } from "./person-link";
import { Poster } from "./poster";
import { GoodWordGroups } from "./rec-card";
import type { Title, TitlePageGoodWord } from "./types";

// Good words on the title page (PRD F16.4, DS 5.7, v3.11.0): a sunken panel
// of cards, apart from the conversations. Card A, "You recommended this",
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

/** The poster, the title, and the note on one line: what this good word says. */
function WordSummary({ title, goodWord: g }: { title: Title; goodWord: TitlePageGoodWord }) {
  return (
    <div className="flex items-center gap-3">
      <Poster title={title} size="row" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-label font-semibold text-default">{title.name}</span>
        {g.note ? (
          <blockquote className="truncate text-body text-default" title={g.note}>
            “{g.note}”
          </blockquote>
        ) : (
          <span className="text-body text-muted">{t("title.noNote")}</span>
        )}
      </div>
    </div>
  );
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

/**
 * Card A (v3.11.0): You recommended this. Your note, who it's shared with,
 * and your conversation. Pending changes show at once.
 */
function YoursCard({ title, goodWord: g, viewer, headingLevel, now }: CardProps & { goodWord: TitlePageGoodWord; viewer: Person }) {
  const Heading = `h${headingLevel}` as "h3" | "h4" | "h5" | "h6";
  return (
    <article className="flex flex-col gap-3 rounded-card bg-surface-raised p-4 shadow-sm">
      <header className="flex items-center gap-3">
        <Avatar person={viewer} size={32} decorative />
        <Heading className="min-w-0 flex-1 text-body-strong text-default">{t("title.youRecommended")}</Heading>
        <time dateTime={g.at.toISOString()} title={fullTime(g.at)} className="text-caption text-muted">
          {relativeTime(g.at, now)}
        </time>
      </header>
      <WordSummary title={title} goodWord={g} />
      <GoodWordGroups groups={g.groups ?? []} friends={g.friends} />
      <ConversationLink title={title} goodWord={g} label={t("title.openYourConversation")} />
    </article>
  );
}

/** One more friend's good word, inside Card B once it's expanded. */
function FriendLine({ title, goodWord: g, now }: { title: Title; goodWord: TitlePageGoodWord; now?: Date }) {
  return (
    <li className="flex gap-3 border-t border-subtle pt-3">
      <Avatar person={g.person} size={32} decorative className="mt-2" />
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <span className="flex flex-wrap items-center gap-x-2">
          <PersonLink person={g.person} />
          <time dateTime={g.at.toISOString()} title={fullTime(g.at)} className="text-caption text-muted">
            {relativeTime(g.at, now)}
          </time>
        </span>
        {g.note ? (
          <blockquote className="line-clamp-2 text-body text-default break-words">“{g.note}”</blockquote>
        ) : (
          <span className="text-body text-muted">{t("title.noNote")}</span>
        )}
        {g.groups && g.groups.length > 0 && <GoodWordGroups groups={g.groups} friends={g.friends} />}
        <ConversationLink title={title} goodWord={g} label={t("title.openTheirConversation", { name: g.person.name })} />
      </div>
    </li>
  );
}

/**
 * Card B (v3.11.0): Mo also recommended this, or "Mo and 2 others". The
 * newest friend's good word in full, and the rest behind Show.
 */
function FriendsCard({ title, goodWords, alsoYou, headingLevel, now }: CardProps & { goodWords: TitlePageGoodWord[]; alsoYou: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const restId = useId();
  const Heading = `h${headingLevel}` as "h3" | "h4" | "h5" | "h6";
  const [first, ...rest] = goodWords;
  const name = first.person.name;
  // The copy with a marker for the name, so the name can be a link to their person view in any language.
  const NAME = "\u0000";
  const [before, after] = (
    rest.length === 0
      ? t(alsoYou ? "title.alsoRecommendedOne" : "title.recommendedOne", { name: NAME })
      : t(alsoYou ? "title.alsoRecommendedMore" : "title.recommendedMore", { name: NAME, count: rest.length })
  ).split(NAME);
  const heading = (
    <>
      {before}
      <NextLink href={`/people/${first.person.id}`} className="rounded-control underline-offset-4 hover:underline">
        {name}
      </NextLink>
      {after}
    </>
  );
  return (
    <article className="flex flex-col gap-3 rounded-card bg-surface-raised p-4 shadow-sm">
      <header className="flex items-center gap-3">
        <AvatarStack people={goodWords.map((g) => g.person)} size={32} max={3} ring="surface-raised" />
        <Heading className="min-w-0 flex-1 text-body-strong text-default">{heading}</Heading>
        <time dateTime={first.at.toISOString()} title={fullTime(first.at)} className="text-caption text-muted">
          {relativeTime(first.at, now)}
        </time>
      </header>
      <WordSummary title={title} goodWord={first} />
      {/* The group it reached you through, as before (groups flag on only). */}
      {first.groups && first.groups.length > 0 && <GoodWordGroups groups={first.groups} friends={first.friends} />}
      <ConversationLink title={title} goodWord={first} label={t("title.openTheirConversation", { name })} />
      {rest.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={restId}
            onClick={() => setExpanded((open) => !open)}
            className="-ms-2 inline-flex min-h-target items-center gap-2 self-start rounded-control px-2 text-label font-medium text-action-text transition duration-fast ease-standard hover:bg-surface-hover fc-edge"
          >
            {expanded ? t("title.showFewer") : t("title.showMore", { count: rest.length })}
            <Icon name={expanded ? "collapse" : "expand"} size={16} />
          </button>
          <ul id={restId} hidden={!expanded} className="flex flex-col gap-3">
            {rest.map((g) => (
              <FriendLine key={g.goodWordId} title={title} goodWord={g} now={now} />
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

type CardProps = { title: Title; headingLevel: 3 | 4 | 5 | 6; now?: Date };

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
  const subLevel = (headingLevel + 1) as 3 | 4 | 5 | 6;
  const headingId = useId();
  const talkId = useId();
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
      <div role="group" aria-labelledby={headingId} className="flex flex-col gap-3 rounded-card bg-surface-sunken p-3 md:p-4">
        <Heading id={headingId} className="flex items-center gap-2 px-1 text-label-caps text-muted">
          {t("title.goodWordsHeading")}
        </Heading>
        {own && <YoursCard title={title} goodWord={own} viewer={viewer} headingLevel={subLevel} now={now} />}
        {others.length > 0 && <FriendsCard title={title} goodWords={others} alsoYou={own !== null} headingLevel={subLevel} now={now} />}
        {others.length === 0 && (
          <p className="px-1 pb-1 text-body text-muted">{own ? t("title.noFriendsYet") : t("titleDetail.noGoodWordsFriends")}</p>
        )}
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
