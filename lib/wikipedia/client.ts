import "server-only";
import { articleUrl } from "./sections";

// Wikidata and Wikipedia, server-side only (PRD 9.8, F16.12). Wikidata only
// tells us which English Wikipedia article a title has; Wikipedia gives that
// article's plain text. Wikimedia asks for a descriptive User-Agent with a
// way to reach us, gzip, one request at a time, and backing off on 429.

const TIMEOUT_MS = 10_000;

function userAgent(): string {
  const site = process.env.APP_URL && /^https:\/\//.test(process.env.APP_URL) ? process.env.APP_URL : "https://goodwordfriends.com";
  return `GoodWord/1.0 (${site}; hello@mail.goodwordfriends.com) title-facts`;
}

export class WikiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "WikiError";
  }
}

async function getJson(url: URL): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": userAgent(), "Api-User-Agent": userAgent(), Accept: "application/json", "Accept-Encoding": "gzip" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    throw new WikiError(`request failed: ${(error as Error).name}`);
  }
  if (!res.ok) throw new WikiError(`responded ${res.status}`, res.status);
  return (await res.json()) as Record<string, unknown>;
}

/** The English Wikipedia article's title for a Wikidata item, or null if it has none. */
export async function englishArticleFor(wikidataId: string): Promise<string | null> {
  if (!/^Q\d{1,12}$/.test(wikidataId)) return null;
  const url = new URL("https://www.wikidata.org/w/api.php");
  Object.entries({
    action: "wbgetentities",
    ids: wikidataId,
    props: "sitelinks",
    sitefilter: "enwiki",
    format: "json",
    formatversion: "2",
    maxlag: "5",
  }).forEach(([k, v]) => url.searchParams.set(k, v));
  const data = await getJson(url);
  const entity = (data.entities as Record<string, Record<string, unknown>> | undefined)?.[wikidataId];
  const link = (entity?.sitelinks as Record<string, { title?: unknown }> | undefined)?.enwiki;
  return typeof link?.title === "string" && link.title.trim() ? link.title : null;
}

export type Article = { title: string; revision: number | null; extract: string; url: string };

/** An article's plain text with `== Heading ==` markers, or null if it doesn't exist. */
export async function fetchArticle(title: string): Promise<Article | null> {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  Object.entries({
    action: "query",
    prop: "extracts|revisions",
    explaintext: "1",
    exsectionformat: "wiki",
    rvprop: "ids",
    titles: title,
    redirects: "1",
    format: "json",
    formatversion: "2",
    maxlag: "5",
  }).forEach(([k, v]) => url.searchParams.set(k, v));
  const data = await getJson(url);
  const page = ((data.query as { pages?: Record<string, unknown>[] } | undefined)?.pages ?? [])[0];
  if (!page || page.missing === true || typeof page.extract !== "string") return null;
  const finalTitle = typeof page.title === "string" ? page.title : title;
  const revisions = page.revisions as { revid?: unknown }[] | undefined;
  const revid = revisions?.[0]?.revid;
  return {
    title: finalTitle,
    revision: typeof revid === "number" ? revid : null,
    extract: page.extract,
    url: articleUrl(finalTitle),
  };
}
