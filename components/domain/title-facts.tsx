import { t } from "@/lib/messages";
import type { Fact } from "@/lib/title-facts/verify";

// Cultural context and Behind the scenes (PRD F16.12, DESIGN-SYSTEM.md 4.2.21):
// up to three short facts retold from the title's Wikipedia article, then the
// credit its license asks for. Context, never a pitch (principle 1).

export const WIKIPEDIA_LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/";

const creditLink =
  "inline-flex min-h-11 items-center text-default underline decoration-strong decoration-1 underline-offset-3 hover:text-action hover:decoration-action";

export function TitleFactList({ facts, wikipediaUrl }: { facts: Fact[]; wikipediaUrl: string }) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex list-disc flex-col gap-3 ps-5 marker:text-muted">
        {facts.map((fact) => (
          <li key={fact.source_sentence} className="text-body text-default">
            {fact.text}
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap items-center gap-x-1 text-caption text-muted">
        <a href={wikipediaUrl} target="_blank" rel="noopener noreferrer" className={creditLink}>
          {t("titleFacts.fromWikipedia")}
          <span className="sr-only"> {t("common.opensInNewTab")}</span>
        </a>
        <span aria-hidden="true">{t("title.metaSeparator")}</span>
        <a href={WIKIPEDIA_LICENSE_URL} target="_blank" rel="noopener noreferrer" className={creditLink}>
          {t("titleFacts.license")}
          <span className="sr-only"> {t("common.opensInNewTab")}</span>
        </a>
      </p>
    </div>
  );
}
