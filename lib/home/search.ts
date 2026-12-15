// Home search (PRD F16.3, v1.16.0): look up a title among your friends'
// recs, or a friend by name. Pure, so the browser searches the loaded Home
// instantly, even offline, and the matching is unit tested.
import type { ListCard, Person } from "@/components/domain/types";

/** Lowercase, accents off, punctuation to spaces: "Grandma's Heist" → "grandma s heist". */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Every word you typed starts a word of the name, in any order ("ferry night" finds The Night Ferry). */
export function matchesQuery(name: string, query: string): boolean {
  const typed = fold(query).split(" ").filter(Boolean);
  if (typed.length === 0) return false;
  const words = fold(name).split(" ");
  return typed.every((part) => words.some((word) => word.startsWith(part)));
}

export type HomeSearch = {
  /** Friends whose name matches, by name. */
  people: Person[];
  /** Titles a friend has recommended whose name matches, in Home's order. */
  cards: ListCard[];
};

export function searchHome(cards: ListCard[], friends: Person[], query: string): HomeSearch {
  const friendIds = new Set(friends.map((f) => f.id));
  return {
    people: friends.filter((f) => matchesQuery(f.name, query)),
    cards: cards.filter(
      (card) => card.goodWords.some((g) => friendIds.has(g.person.id)) && matchesQuery(card.title.name, query),
    ),
  };
}
