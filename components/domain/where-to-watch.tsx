import Image from "next/image";
import { t } from "@/lib/messages";
import { logoSrc } from "@/lib/tmdb/images";
import type { Provider, WatchProviders } from "@/lib/tmdb/normalize";
import { splitProviders } from "@/lib/titles/major-services";
import { Icon } from "../icon";
import { Skeleton, SkeletonRegion } from "../ui/skeleton";

// Where to watch (PRD F6, DS 5.7): the viewer's region, grouped Stream / Rent
// / Buy, provider logos and names linking out through TMDB's watch link.
// JustWatch attribution sits beneath, as TMDB's terms require (PRD 9.2).
// Links open in a new tab, so the choice in progress isn't lost (DS 4.1.3).

const KINDS = ["stream", "rent", "buy"] as const;

export const JUSTWATCH_URL = "https://www.justwatch.com";

function ProviderLink({ provider, href }: { provider: Provider; href: string | null }) {
  const content = (
    <>
      {provider.logo ? (
        // A 32px logo from TMDB's image CDN; the name beside it is the label.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc(provider.logo)}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          decoding="async"
          className="size-8 shrink-0 rounded-control bg-surface-sunken"
        />
      ) : (
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-control bg-surface-sunken text-caption font-semibold text-muted">
          {Array.from(provider.name)[0]}
        </span>
      )}
      <span className="min-w-0 text-body text-default">{provider.name}</span>
    </>
  );
  if (!href) return <span className="flex min-h-target items-center gap-3">{content}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-provider-id={provider.id}
      className="group -mx-2 flex min-h-target items-center gap-3 rounded-control px-2 transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed"
    >
      {content}
      <Icon name="external" size={16} className="ms-auto shrink-0 text-muted" />
      <span className="sr-only">{t("common.opensInNewTab")}</span>
    </a>
  );
}

/** Stream, Rent, and Buy, each with its providers; groups with none are left out. */
function ProviderGroups({ providers, headingLevel }: { providers: WatchProviders; headingLevel: 3 | 4 | 5 }) {
  const Heading = `h${headingLevel}` as const;
  return KINDS.filter((kind) => providers[kind].length > 0).map((kind) => (
    <div key={kind} className="flex flex-col gap-1">
      <Heading className="text-label font-semibold text-muted">{t(`whereToWatch.${kind}`)}</Heading>
      <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
        {providers[kind].map((provider) => (
          <li key={provider.id}>
            <ProviderLink provider={provider} href={providers.link} />
          </li>
        ))}
      </ul>
    </div>
  ));
}

export function WhereToWatchList({
  providers,
  headingLevel = 3,
}: {
  providers: WatchProviders;
  /** One below the "Where to watch" heading. */
  headingLevel?: 3 | 4 | 5;
}) {
  const any = KINDS.some((kind) => providers[kind].length > 0);
  // The major services first; the rest behind See more streaming services (DS 5.7, v3.16.0).
  const { major, more, hasMore } = splitProviders(providers);
  return (
    <div className="flex flex-col gap-4">
      {!any ? (
        <p className="text-body text-muted">{t("whereToWatch.none")}</p>
      ) : (
        <>
          <ProviderGroups providers={major} headingLevel={headingLevel} />
          {hasMore && (
            <details className="group flex flex-col">
              <summary className="-mx-2 flex min-h-target cursor-pointer list-none items-center gap-2 rounded-control px-2 text-label font-semibold text-action-text transition duration-fast ease-standard hover:bg-surface-hover [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">{t("whereToWatch.seeMore")}</span>
                <span className="hidden group-open:inline">{t("whereToWatch.seeFewer")}</span>
                <Icon name="expand" size={16} className="shrink-0 group-open:hidden" />
                <Icon name="collapse" size={16} className="hidden shrink-0 group-open:block" />
              </summary>
              <div className="flex flex-col gap-4 pt-2">
                <ProviderGroups providers={more} headingLevel={headingLevel} />
              </div>
            </details>
          )}
        </>
      )}
      <p className="flex flex-wrap items-center gap-x-2 text-caption text-muted">
        {t("whereToWatch.attributionBefore")}
        <a href={JUSTWATCH_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-control">
          <Image src="/attribution/justwatch.webp" alt={t("whereToWatch.justWatchLogo")} width={98} height={16} className="h-4 w-auto" />
        </a>
      </p>
    </div>
  );
}

/** While the region's providers load: rows in the list's exact shape (DS 4.1.17). */
export function WhereToWatchSkeleton() {
  return (
    <SkeletonRegion label={t("whereToWatch.loading")}>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-16 rounded-control" />
        {[0, 1].map((i) => (
          <div key={i} className="flex min-h-target items-center gap-3">
            <Skeleton className="size-8 rounded-control" />
            <Skeleton className="h-4 w-28 rounded-control" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}
