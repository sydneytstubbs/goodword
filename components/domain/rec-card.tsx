"use client";

import NextLink from "next/link";
import { useEffect, useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { conversationsEnabled, groupsEnabled } from "@/lib/flags";
import { fullTime, nameList, relativeTime, runtime } from "@/lib/format";
import { t, tRich } from "@/lib/messages";
import { Icon, type IconName } from "../icon";
import { Avatar, AvatarStack } from "../ui/avatar";
import { TextLink } from "../ui/text-link";
import { LabelBadge, UnreadDot } from "../ui/badge";
import { GroupChip, FriendsChip } from "../ui/chip";
import type { CastMember } from "@/lib/tmdb/normalize";
import type { ShownFacts } from "@/lib/title-facts/verify";
import { CastRow } from "./cast-row";
import { Poster } from "./poster";
import { TitleFactList } from "./title-facts";
import { cardAccessibleName, titleMeta, vouchedByCompact } from "./title-meta";
import type { GoodWord, Group, ListCard, Person, Title } from "./types";

// Rec card (DESIGN-SYSTEM.md 4.2.2): one component, three variants.
// The whole card is one link to the detail screen, named as a sentence.

type Common = {
  title: Title;
  goodWords: GoodWord[];
  viewerId?: string;
};

export function VouchedByRow({ goodWords, viewerId }: { goodWords: GoodWord[]; viewerId?: string }) {
  if (goodWords.length === 0) return null;
  return (
    // Names wrap rather than truncate: never fewer than 8 visible characters (DS 3.2.2).
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <AvatarStack people={goodWords.map((g) => g.person)} size={24} />
      <span className="text-caption text-muted">{vouchedByCompact(goodWords, viewerId)}</span>
    </span>
  );
}

function latestNote(goodWords: GoodWord[]): string | undefined {
  return [...goodWords].filter((g) => g.note).sort((a, b) => b.at.getTime() - a.at.getTime())[0]?.note;
}

/**
 * grid: lists. No card box; the poster is the object. The poster variant
 * (My Recs, DS 4.2.2 v3.7.0) shows only the poster; its link still names
 * everything the card would show.
 */
export function RecCardGrid({
  title,
  goodWords,
  viewerId,
  href,
  variant = "card",
  isNew = false,
  commentCount = 0,
  unseenComments = false,
  eager,
  lists,
  friends = false,
  overlay,
  className,
}: Common & {
  href: string;
  variant?: "card" | "poster";
  /** A control floating on the poster's top corner, beside the link (My Recs' More, v3.11.0). */
  overlay?: ReactNode;
  isNew?: boolean;
  commentCount?: number;
  unseenComments?: boolean;
  eager?: boolean;
  /** My Recs: the groups it's shared into; empty means "Only you" (PRD F5.3). */
  lists?: Group[];
  /** My Recs: shared with your friends too (PRD F16.2). */
  friends?: boolean;
  className?: string;
}) {
  const note = latestNote(goodWords);
  // Comment counts only while conversations are on (PRD v1.14.0, F16.5).
  if (!conversationsEnabled) commentCount = 0;
  const link = (
    <NextLink
      href={href}
      aria-label={[
        cardAccessibleName(title, goodWords, viewerId),
        lists && sharedLabel(lists, friends),
        // The badge is inside the link, so its text goes in the name (DS 4.1.11).
        isNew && `${t("common.new")}.`,
        commentCount > 0 && `${t("title.comments", { count: commentCount })}.`,
        commentCount > 0 && unseenComments && `${t("title.unseenComments")}.`,
      ]
        .filter(Boolean)
        .join(" ")}
      className={cn("group flex flex-col gap-2.5 rounded-poster", className)}
    >
      <span className="relative block">
        <Poster title={title} eager={eager} className="transition-shadow duration-fast ease-standard group-hover:shadow-md" />
        {isNew && <LabelBadge className="absolute top-2 start-2" />}
      </span>
      {variant === "card" && (
        <>
          <span className="flex flex-col gap-1">
            <span className="line-clamp-2 text-card-title text-default">{title.name}</span>
            <span className="flex items-center gap-2 text-caption text-muted">
              {titleMeta(title)}
              {commentCount > 0 && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Icon name="comment" size={16} />
                  {commentCount}
                  {unseenComments && <UnreadDot size={6} />}
                </span>
              )}
            </span>
          </span>
          <VouchedByRow goodWords={goodWords} viewerId={viewerId} />
          {note && <span className="line-clamp-2 text-caption text-muted">“{note}”</span>}
          {lists && (
            <span className="flex flex-wrap gap-1">
              {lists.length === 0 && !friends ? (
                <span className="inline-flex items-center gap-1 text-caption text-muted">
                  <Icon name="private" size={16} />
                  {t("vouch.onlyYou")}
                </span>
              ) : (
                <>
                  {friends && <FriendsChip label={t("vouch.friendsChip")} />}
                  {lists.map((group) => (
                    <GroupChip key={group.id} group={group} />
                  ))}
                </>
              )}
            </span>
          )}
        </>
      )}
    </NextLink>
  );
  if (!overlay) return link;
  // A button can't sit inside a link, so the control is the link's sibling.
  return (
    <div className="relative">
      {link}
      <div className="absolute top-2 end-2">{overlay}</div>
    </div>
  );
}

/** row: search results and dense lists. The vouch button is a separate target. */
export function RecCardRow({
  title,
  goodWords,
  viewerId,
  href,
  annotation,
  trailing,
}: Common & {
  href: string;
  /** Replaces the vouched-by row, e.g. "In your Recs" in search. */
  annotation?: ReactNode;
  /** The vouch button. */
  trailing?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-subtle py-3">
      <NextLink
        href={href}
        aria-label={cardAccessibleName(title, goodWords, viewerId)}
        className="group flex min-w-0 flex-1 items-center gap-3 rounded-control"
      >
        <Poster title={title} size="row" />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="line-clamp-2 text-card-title text-default">{title.name}</span>
          <span className="text-caption text-muted">{titleMeta(title)}</span>
          {annotation ?? <VouchedByRow goodWords={goodWords} viewerId={viewerId} />}
        </span>
      </NextLink>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </div>
  );
}

/**
 * A collapsible section on the title page (DS 5.7): a heading holding a
 * disclosure button, collapsed by default. The content stays in the DOM (it
 * can stream in while closed), hidden until opened. A link to `#id` opens it.
 */
export function CollapsibleSection({
  id,
  icon,
  title,
  headingLevel = 2,
  defaultOpen = false,
  summary,
  children,
}: {
  id: string;
  icon: IconName;
  title: string;
  headingLevel?: 2 | 3 | 4 | 5;
  defaultOpen?: boolean;
  /** One line on the right of the row ("Film · 2023 · 1h 52m"); the panel holds the same facts, so it's not in the button's name. */
  summary?: string;
  children: ReactNode;
}) {
  const Heading = `h${headingLevel}` as const;
  const [open, setOpen] = useState(defaultOpen);
  const regionId = useId();
  useEffect(() => {
    const fromHash = () => {
      if (window.location.hash === `#${id}`) setOpen(true);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [id]);
  return (
    // Not a landmark: its heading gives it structure, and the page can hold two (the styleguide does).
    <div id={id} className="scroll-mt-20 border-b border-subtle">
      <Heading className="text-body-strong text-default">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={regionId}
          onClick={() => setOpen((o) => !o)}
          className="-mx-2 flex min-h-15 w-full items-center gap-3 rounded-control px-2 text-start transition duration-fast ease-standard hover:bg-surface-hover"
        >
          <Icon name={icon} size={20} className="shrink-0" />
          <span className="shrink-0">{title}</span>
          <span aria-hidden="true" className="min-w-0 flex-1 truncate text-end text-caption text-muted">
            {summary}
          </span>
          <Icon name={open ? "collapse" : "expand"} size={20} className="shrink-0 text-muted" />
        </button>
      </Heading>
      <div id={regionId} hidden={!open} className="pb-6 pt-1">
        {children}
      </div>
    </div>
  );
}

/** Details (DS 5.7): type, year, runtime or seasons, genres, and the original title, as a description list. */
export function TitleDetails({ title, originalTitle }: { title: Title; originalTitle?: string }) {
  const rows: Array<[string, string]> = [[t("title.detailType"), t(`title.${title.type}`)]];
  if (title.year) rows.push([t("title.detailYear"), String(title.year)]);
  if (title.type === "movie" && title.runtime) rows.push([t("title.detailRuntime"), runtime(title.runtime)]);
  if (title.type === "tv" && title.seasons) rows.push([t("title.detailSeasons"), t("title.seasons", { count: title.seasons })]);
  if (title.genres.length > 0) rows.push([t("title.genres"), title.genres.join(t("title.metaSeparator"))]);
  if (originalTitle) rows.push([t("title.detailOriginalTitle"), originalTitle]);
  return (
    <dl className="flex flex-col gap-3">
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className="text-caption text-muted">{label}</dt>
          <dd className="text-body text-default">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * detail: the title screen (DS 4.2.2, 5.7; PRD F16.4, v3.6.0): the hero
 * poster, always the full width of the screen, with Back floating on it;
 * then, in a 480px column, the title, how many people you know recommend
 * it, the vouch button, Want to watch, and the overview; then From your friends;
 * then the group conversations; then where to watch, cast, why it matters,
 * behind the scenes, and details, collapsed (F16.12).
 */
export function RecCardDetail({
  title,
  headingLevel = 1,
  vouchButton,
  wantToWatchButton,
  overview,
  people,
  conversation,
  whereToWatch,
  originalTitle,
  cast,
  facts,
  back,
  knownCount = 0,
}: {
  title: Title;
  /** title-l is the page's h1 (DS 3.2.2); /styleguide renders it lower. */
  headingLevel?: 1 | 2 | 3 | 4;
  /** The page's one primary action, under the title. */
  vouchButton: ReactNode;
  /** Add to my want to watch, under it (PRD F17). */
  wantToWatchButton?: ReactNode;
  /** The overview, clamped with More and Less. */
  overview?: ReactNode;
  /** From your friends: the good words you can see and their conversations (PRD F16.4). */
  people: ReactNode;
  /** Group conversations, after the good words (DS 5.7, 5.17). */
  conversation?: ReactNode;
  /** In its own collapsed section. */
  whereToWatch?: ReactNode;
  /** For Details, when it differs from the title. */
  originalTitle?: string;
  /** Top billed cast, in its own collapsed section; hidden when empty (PRD F16.12). */
  cast?: CastMember[];
  /** Cultural context and Behind the scenes, each in its own collapsed section when it has facts (F16.12). */
  facts?: ShownFacts | null;
  /** Back, floating on the poster's top-left corner. */
  back?: ReactNode;
  /** Good words from people you know, not yours (PRD F16.4); hidden at 0. */
  knownCount?: number;
}) {
  const Heading = `h${headingLevel}` as const;
  const subLevel = (headingLevel + 1) as 2 | 3 | 4 | 5;
  // Step down to 44px when 56px would need three lines (DS 3.2.2).
  const long = title.name.length > 22;
  return (
    <div className="flex w-full flex-col">
      <div className="relative">
        <Poster title={title} size="hero" eager />
        {back && <div className="absolute inset-x-0 top-0 flex p-3 pt-safe">{back}</div>}
      </div>
      <div className="mx-auto flex w-full max-w-title-page flex-col gap-6 px-4 pt-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Heading className={cn("text-default", long ? "text-title-l-step" : "text-title-l")}>{title.name}</Heading>
            {knownCount > 0 && (
              <p className="flex items-center gap-2 text-caption text-muted">
                <Icon name="list" size={16} className="shrink-0" />
                {t("title.knownCount", { count: knownCount })}
              </p>
            )}
          </div>
          {/* Add to watch list, then Recommend this, as on a Home card; one fills the row once you've recommended it (v3.16.0). */}
          <div className="flex gap-2 *:min-w-0 *:flex-1">
            {wantToWatchButton}
            {vouchButton}
          </div>
          {overview}
        </div>
        {people}
        {conversation}
        {/* More about this title: collapsed by default (PRD F16.4). */}
        <div className="flex flex-col border-t border-subtle">
          {whereToWatch && (
            <CollapsibleSection id="where-to-watch" icon="whereToWatch" title={t("title.whereToWatch")} headingLevel={subLevel}>
              {whereToWatch}
            </CollapsibleSection>
          )}
          {cast && cast.length > 0 && (
            <CollapsibleSection id="cast" icon="cast" title={t("title.cast")} headingLevel={subLevel}>
              <CastRow cast={cast} />
            </CollapsibleSection>
          )}
          {facts && facts.matters.length > 0 && (
            <CollapsibleSection id="why-it-matters" icon="whyItMatters" title={t("title.whyItMatters")} headingLevel={subLevel}>
              <TitleFactList facts={facts.matters} wikipediaUrl={facts.wikipediaUrl} />
            </CollapsibleSection>
          )}
          {facts && facts.behind.length > 0 && (
            <CollapsibleSection id="behind-the-scenes" icon="behindTheScenes" title={t("title.behindTheScenes")} headingLevel={subLevel}>
              <TitleFactList facts={facts.behind} wikipediaUrl={facts.wikipediaUrl} />
            </CollapsibleSection>
          )}
          <CollapsibleSection id="title-details" icon="details" title={t("title.details")} headingLevel={subLevel} summary={titleMeta(title, true)}>
            <TitleDetails title={title} originalTitle={originalTitle} />
          </CollapsibleSection>
        </div>
      </div>
    </div>
  );
}

/** "Shared with your friends. On College crew." or "Only you." for a card's accessible name. */
function sharedLabel(groups: Group[], friends: boolean): string {
  const parts = [
    friends && `${t("vouch.sharedWithFriends")}.`,
    groups.length > 0 && `${t("vouch.sharedIn", { groups: nameList(groups.map((g) => g.name)) })}.`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : `${t("vouch.onlyYou")}.`;
}

/** Which of the viewer's groups a good word is in, and friends; "Only you" when none (PRD F6, F16.2). */
export function GoodWordGroups({ groups: inGroups, friends = false }: { groups: Group[]; friends?: boolean }) {
  // With the groups flag off there are no group chips; a good word that's in a
  // group shows nothing rather than "Only you", so it never understates who sees it (PRD F16.7).
  const groups = groupsEnabled ? inGroups : [];
  if (!groupsEnabled && inGroups.length > 0 && !friends) return null;
  if (groups.length === 0 && !friends) {
    return (
      <span className="inline-flex items-center gap-1 text-caption text-muted">
        <Icon name="private" size={16} />
        {t("vouch.onlyYou")}
      </span>
    );
  }
  return (
    <span className="flex flex-wrap gap-1">
      <span className="sr-only">{sharedLabel(groups, friends)}</span>
      {friends && (
        <span aria-hidden="true">
          <FriendsChip label={t("vouch.friendsChip")} />
        </span>
      )}
      {groups.map((group) => (
        <span key={group.id} aria-hidden="true">
          <GroupChip group={group} />
        </span>
      ))}
    </span>
  );
}

/** "Jonah", "Jonah and Tess", "Jonah, Tess and 2 more"; you're "You" (DS 4.2.2 home). */
function homeWho(goodWords: GoodWord[], viewerId: string): string {
  const names = goodWords.map((g) => (g.person.id === viewerId ? t("common.you") : g.person.name));
  if (names.length === 1) return names[0];
  if (names.length === 2) return t("home.whoTwo", { a: names[0], b: names[1] });
  return t("home.whoMore", { a: names[0], b: names[1], count: names.length - 2 });
}

/** Where a name on a Home card goes: their profile, or yours (DS 4.2.2 home, v3.15.0). */
const profileHref = (person: Person, viewerId: string) => (person.id === viewerId ? "/you" : `/people/${person.id}`);

/** A name that opens that person's profile. Inline, so the row's text still reads as one line. */
function NameLink({ person, viewerId, children }: { person: Person; viewerId: string; children: ReactNode }) {
  return (
    <NextLink href={profileHref(person, viewerId)} className="rounded-control text-body-strong text-default hover:underline">
      {children}
    </NextLink>
  );
}

/** homeWho, with each name a link to that person's profile (v3.15.0). */
function HomeWhoLinks({ goodWords, viewerId, recommend = false }: { goodWords: GoodWord[]; viewerId: string; recommend?: boolean }) {
  const people = goodWords.map((g) => g.person);
  const name = (i: number) => (
    <NameLink key={people[i].id} person={people[i]} viewerId={viewerId}>
      {people[i].id === viewerId ? t("common.you") : people[i].name}
    </NameLink>
  );
  if (people.length === 1 && !recommend) return name(0);
  // Split the message around its names so the words between them stay translatable.
  const A = "\u0000a\u0000";
  const B = "\u0000b\u0000";
  // "You and Mo recommend this" (v1.18.0): the line says what they did.
  const text =
    people.length === 1
      ? t(people[0].id === viewerId ? "home.whoYouLine" : "home.whoOneLine", { a: A })
      : people.length === 2
        ? t(recommend ? "home.whoTwoLine" : "home.whoTwo", { a: A, b: B })
        : t(recommend ? "home.whoMoreLine" : "home.whoMore", { a: A, b: B, count: people.length - 2 });
  return (
    <span className="text-body text-default">
      {text.split(/(\u0000[ab]\u0000)/).map((part, i) => (part === A ? name(0) : part === B ? name(1) : <span key={`t${i}`}>{part}</span>))}
    </span>
  );
}

/**
 * home (Home, DS 4.2.2, 5.19, v3.9.0): image-first, like a photo a friend
 * shared. Who recommended it and when; the poster (a link to the title page),
 * with Share floating on it; the note right under it as its caption, a serif
 * pull quote with "Tess's good word" (v3.14.0); Add to watch list and
 * Recommend this, side by side; then Comments from friends: the count, View
 * all, the latest comment, and your own "Add a comment…". No title data: the poster carries the name, and the rest is on
 * the title page. Never likes or counts of views. Several targets, so the
 * card itself isn't a link.
 */
export function RecCardHome({
  card,
  viewer,
  href,
  conversationHref,
  composeHref,
  group,
  vouchButton,
  wantToWatchButton,
  shareButton,
  yoursTag,
  eager = false,
  now,
}: {
  card: ListCard;
  /** You: named "You" on the card, and the avatar beside "Add a comment…". */
  viewer: Person;
  /** The title page. */
  href: string;
  /** The conversation its comments open. */
  conversationHref: string;
  /** The same conversation with the composer focused; defaults to `conversationHref`. */
  composeHref?: string;
  /** The group it reached you through, when nothing on it came through friendship (groups flag on only). */
  group?: Group;
  /** Recommend this; nothing once you've recommended it (Your good word is on the poster, `yoursTag`). */
  vouchButton?: ReactNode;
  /** Add to watch list (PRD F17); hidden once you've recommended it. */
  wantToWatchButton?: ReactNode;
  /** Share, floating on the poster's top-right corner. */
  shareButton?: ReactNode;
  /** Your good word, as a tag on the poster's bottom-left corner once you've recommended it (v3.20.0). */
  yoursTag?: ReactNode;
  /** The first card's poster loads eagerly (DS 9). */
  eager?: boolean;
  now?: Date;
}) {
  const { title, goodWords } = card;
  const who = homeWho(goodWords, viewer.id);
  const newest = goodWords[0];
  // Home leads with a friend's words: the newest note from someone else (yours only if theirs are missing).
  const noted = goodWords.find((g) => g.person.id !== viewer.id) ?? newest;
  const comments = card.comments?.count ?? 0;
  const latest = card.latestComment;
  const commentsId = useId();
  // The title page, under the note (v1.18.0): its good words, where to watch, and the rest.
  const seeAll = (
    <TextLink href={href} variant="standalone" className="self-start">
      {t("home.seeDetails")}
      <span className="sr-only">, {title.name}</span>
    </TextLink>
  );
  return (
    // Full width, past the column's padding; a sunken band between cards (DS 4.2.2 home, v3.9.0).
    <article aria-label={t("home.cardName", { who, title: title.name })} className="-mx-4 flex flex-col bg-surface">
      <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
        <AvatarStack people={goodWords.map((g) => g.person)} size={32} ring="surface" />
        <HomeWhoLinks goodWords={goodWords} viewerId={viewer.id} recommend />
        {newest && (
          <time dateTime={newest.at.toISOString()} title={fullTime(newest.at)} className="text-caption text-muted">
            {relativeTime(newest.at, now)}
          </time>
        )}
        {group && <GroupChip group={group} />}
        {/* Recommended to you in particular (PRD F4.1, v1.18.0): quiet, in the header. */}
        {card.forYouFrom && card.forYouFrom.length > 0 && (
          <span className="inline-flex items-center gap-1 text-caption font-semibold text-action-text">
            <Icon name="vouched" size={16} />
            {t("home.forYou")}
          </span>
        )}
      </div>
      <div className="relative">
        <NextLink href={href} aria-label={card.isNew ? `${title.name}. ${t("common.new")}.` : title.name} className="block">
          <Poster title={title} size="feature" eager={eager} />
        </NextLink>
        {card.isNew && <LabelBadge className="pointer-events-none absolute top-4 start-4" />}
        {shareButton && <div className="absolute top-3 end-3">{shareButton}</div>}
        {yoursTag && <div className="absolute bottom-3 start-3">{yoursTag}</div>}
      </div>
      {/* The note, as an Instagram caption: the author's name, then their words, one run of text (DS 4.2.2 home, v3.15.0). */}
      {noted?.note ? (
        <div className="flex flex-col items-start gap-2 px-4 pt-3">
          <p className="text-body text-default break-words">
            <NameLink person={noted.person} viewerId={viewer.id}>
              {noted.person.name}
            </NameLink>{" "}
            {noted.note}
          </p>
          {seeAll}
        </div>
      ) : (
        <div className="flex px-4 pt-3">{seeAll}</div>
      )}
      {/* Add to watch list, then Recommend this; none once you've recommended it (the tag is on the poster). */}
      {wantToWatchButton || vouchButton ? (
        <div className="flex gap-2 px-4 pt-4 pb-5 *:min-w-0 *:flex-1">
          {wantToWatchButton}
          {vouchButton}
        </div>
      ) : (
        <div className="pb-5" />
      )}
      {/* Comments from friends, only while conversations are on (PRD v1.14.0, F16.5). */}
      {conversationsEnabled && (
        <section aria-labelledby={comments > 0 ? commentsId : undefined} className="flex flex-col gap-3 border-t border-subtle px-4 pt-4 pb-5">
          {comments > 0 && (
            <>
              <div className="flex items-center justify-between gap-3">
                {/* "Comments from friends (2)": one baseline; the count never wraps away from its words (v3.14.0). */}
                <h3 id={commentsId} className="flex min-w-0 items-baseline gap-1 text-label font-semibold text-default">
                  <span>{t("home.commentsHeading")}</span>
                  <span className="whitespace-nowrap font-normal text-muted tabular-nums">{t("home.commentsCount", { count: comments })}</span>
                  {card.comments?.unseen && <UnreadDot size={6} label={t("title.unseenComments")} className="self-center" />}
                </h3>
                <TextLink href={conversationHref} variant="standalone" aria-label={t("home.viewAllLabel", { count: comments, title: title.name })}>
                  {t("home.viewAll")}
                </TextLink>
              </div>
              {latest && (
                <NextLink
                  href={conversationHref}
                  className="-mx-2 flex min-h-target items-center gap-3 rounded-control px-2 py-1 transition duration-fast ease-standard hover:bg-surface-hover"
                >
                  {latest.authorId && <Avatar person={{ id: latest.authorId, name: latest.authorName }} size={32} decorative />}
                  <span className="min-w-0 flex-1 truncate text-body text-default">
                    <span className="text-body-strong">{latest.authorName}</span>{" "}
                    <span className={cn(latest.text === null && "text-muted italic")}>{latest.text === null ? t("spoiler.preview") : latest.text}</span>
                  </span>
                </NextLink>
              )}
            </>
          )}
          <div className="flex items-center gap-3">
            <Avatar person={viewer} size={32} decorative />
            <NextLink
              href={composeHref ?? conversationHref}
              className="flex min-h-target min-w-0 flex-1 items-center rounded-pill bg-surface-sunken px-5 text-body text-muted transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed"
            >
              {t("conversation.addComment")}
              <span className="sr-only">, {title.name}</span>
            </NextLink>
          </div>
        </section>
      )}
      <div aria-hidden="true" className="h-2 bg-surface-sunken" />
    </article>
  );
}

/** One quiet line for a friend's import (DS 4.2.15), linking to their person view. */
export function ImportRollupLine({ person, count, at, now }: { person: Person; count: number; at: Date; now?: Date }) {
  return (
    <NextLink
      href={`/people/${person.id}`}
      className="-mx-2 flex min-h-target items-center gap-3 rounded-control border-b border-subtle px-2 py-3 transition duration-fast ease-standard hover:bg-surface-hover"
    >
      <Avatar person={person} size={24} decorative />
      <span className="min-w-0 flex-1 text-body text-default">{tRich("home.rollup", { name: person.name, count })}</span>
      <time dateTime={at.toISOString()} title={fullTime(at)} className="text-caption text-muted">
        {relativeTime(at, now)}
      </time>
    </NextLink>
  );
}

