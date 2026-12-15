import { describe, expect, it } from "vitest";
import type { ListCard, Person } from "@/components/domain/types";
import { fold, matchesQuery, searchHome } from "./search";

const priya: Person = { id: "priya", name: "Priya" };
const jonah: Person = { id: "jonah", name: "Jonah" };
const bea: Person = { id: "bea", name: "Bea" };

function card(name: string, people: Person[]): ListCard {
  return {
    title: { id: name, type: "movie", name, genres: [], accent: "plum" },
    goodWords: people.map((person) => ({ person, at: new Date("2026-12-01T00:00:00Z") })),
  };
}

describe("matching (PRD F16.3, v1.16.0)", () => {
  it("ignores case, accents, and punctuation", () => {
    expect(fold("Grandma's Héist")).toBe("grandma s heist");
    expect(matchesQuery("Grandma's Heist", "grandmas")).toBe(false);
    expect(matchesQuery("Grandma's Heist", "grandma")).toBe(true);
    expect(matchesQuery("Grandma's Heist", "HEIST")).toBe(true);
    expect(matchesQuery("Moth Season", "moth seas")).toBe(true);
  });

  it("matches the start of words, in any order", () => {
    expect(matchesQuery("The Night Ferry", "ferry night")).toBe(true);
    expect(matchesQuery("The Night Ferry", "erry")).toBe(false);
    expect(matchesQuery("The Night Ferry", "  ")).toBe(false);
  });
});

describe("searchHome", () => {
  const cards = [card("The Night Ferry", [priya]), card("Low Tide Club", [bea]), card("Moth Season", [jonah, bea])];
  const friends = [priya, jonah];

  it("finds titles only a friend has recommended", () => {
    expect(searchHome(cards, friends, "night").cards.map((c) => c.title.name)).toEqual(["The Night Ferry"]);
    // Bea isn't a friend (she reached Home through a group).
    expect(searchHome(cards, friends, "low tide").cards).toEqual([]);
    expect(searchHome(cards, friends, "moth").cards.map((c) => c.title.name)).toEqual(["Moth Season"]);
  });

  it("finds friends by name", () => {
    expect(searchHome(cards, friends, "pri").people).toEqual([priya]);
    expect(searchHome(cards, friends, "bea").people).toEqual([]);
  });
});
