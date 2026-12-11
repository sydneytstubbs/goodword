"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { activeCount, clearFilters, isFiltered, toggle, type Filters, type Length, type Sort } from "@/lib/good-words/filters";
import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { Button } from "../ui/button";
import { ChipButton, FilterChip } from "../ui/chip";
import { Menu } from "../ui/menu";
import { Sheet } from "../ui/sheet";
import { TextLink } from "../ui/text-link";
import type { Group, Person, Service } from "./types";
import { ViewModeToggle } from "./view-mode-toggle";
import type { LayoutMode } from "@/lib/layout-mode";

// The list's filter bar (DS 5.6, PRD F5.4, v1.10.0). One quiet row that
// scrolls sideways on phones: Filters (named, with how many are on), then
// anything picked in the sheet that the row wouldn't otherwise show, as
// selected chips, so what's on is always in view; then the filters people
// reach for most: Movies, Shows, On my services, and the three most common
// services. Sort sits apart at the end. With filters on, one line under the
// row gives the result count and Clear all. Every chip toggles, filters apply
// at once, and they combine with OR within a kind and AND across kinds.

export type Counted<T> = T & { count: number };

/** How the URL changes: the type filter pushes a history entry; everything else replaces (PRD 6.3). */
export type FilterChange = (next: Filters, history: "push" | "replace") => void;

export type FilterOptions = {
  /** Every service on the list, one per family, most common first, with counts under the other filters. */
  services: Array<Counted<Service>>;
  /** Genre families on the list, most common first. */
  genres: Array<Counted<{ name: string }>>;
  /** Who recommended what's on the list (not you), most cards first. Shown with two or more. */
  people?: Array<Counted<Person>>;
  /** My Recs only: filter by the groups a good word is shared into (F5.3). */
  groups?: Group[];
  /** Whether the viewer has picked their streaming services, for "On my services" (P1). */
  hasMyServices?: boolean;
  /** Home and group lists: you've recommended something here, so you can leave those out. */
  canHideMine?: boolean;
};

const QUICK_SERVICES = 3;

const LENGTHS: Length[] = [30, 120, "season"];
const lengthName = (length: Length) =>
  t(length === 30 ? "filters.length30" : length === 120 ? "filters.length120" : "filters.lengthSeason");

const TYPES = ["movie", "tv"] as const;
const typeName = (type: (typeof TYPES)[number]) => t(type === "movie" ? "filters.movies" : "filters.shows");
const sortLabel = (sort: Sort) => t(sort === "newest" ? "filters.newest" : "filters.vouched");

export function FilterBar({
  filters,
  options,
  resultLabel,
  onChange,
  stuck = false,
  sortable = true,
  defaultLayout,
}: {
  filters: Filters;
  options: FilterOptions;
  /** "12 good words": what's left with the filters on. */
  resultLabel: string;
  onChange: FilterChange;
  /** A hairline once the list scrolls under the bar. */
  stuck?: boolean;
  /** Home and Want to watch have no sort: they're always newest first (DS 5.19). */
  sortable?: boolean;
  /** Shows the view mode toggle (DS 4.1.25), with this surface's default. */
  defaultLayout?: LayoutMode;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const filtered = isFiltered(filters);
  const count = activeCount(filters);
  const set = (next: Partial<Filters>, history: "push" | "replace" = "replace") => onChange({ ...filters, ...next }, history);
  const clear = () => onChange(clearFilters(filters), "replace");

  const quickServices = options.services.slice(0, QUICK_SERVICES);
  const quickIds = new Set(quickServices.map((s) => s.id));
  const serviceName = new Map(options.services.map((s) => [s.id, s.name]));
  const groupName = new Map((options.groups ?? []).map((g) => [g.id, g.name]));
  const personName = new Map((options.people ?? []).map((p) => [p.id, p.name]));
  // Filters on that the row doesn't otherwise show; tapping one turns it off.
  const picked: Array<{ key: string; label: string; off: () => void }> = [
    ...filters.services
      .filter((id) => !quickIds.has(id))
      .map((id) => ({ key: `s${id}`, label: serviceName.get(id) ?? "", off: () => set({ services: toggle(filters.services, id) }) })),
    ...filters.people.map((id) => ({
      key: `r${id}`,
      label: t("filters.from", { name: personName.get(id) ?? "" }),
      off: () => set({ people: toggle(filters.people, id) }),
    })),
    ...filters.genres.map((genre) => ({ key: `g${genre}`, label: genre, off: () => set({ genres: toggle(filters.genres, genre) }) })),
    ...(filters.length ? [{ key: "length", label: lengthName(filters.length), off: () => set({ length: null }) }] : []),
    ...filters.groups.map((id) => ({ key: `p${id}`, label: groupName.get(id) ?? "", off: () => set({ groups: toggle(filters.groups, id) }) })),
    ...(filters.hideMine ? [{ key: "hideMine", label: t("filters.hideMine"), off: () => set({ hideMine: false }) }] : []),
  ];

  return (
    <div
      role="group"
      aria-label={t("filters.barLabel")}
      className={cn(
        "sticky top-0 z-sticky -mx-4 flex flex-col gap-2 border-b bg-surface px-4 py-3 transition-colors duration-fast ease-standard",
        stuck ? "border-subtle" : "border-transparent",
      )}
    >
      <div className="flex items-center gap-2">
        <div className="-my-2 -ms-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-2 ps-4 pe-1 scrollbar-none">
          <ChipButton
            label={t("filters.filtersButton")}
            icon="filters"
            count={count}
            countLabel={t("filters.filtersActive", { count })}
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(true)}
          />
          {picked.map((chip) => (
            <FilterChip key={chip.key} label={chip.label} selected onClick={chip.off} />
          ))}
          {TYPES.map((type) => (
            <FilterChip
              key={type}
              label={typeName(type)}
              selected={filters.type === type}
              onClick={() => set({ type: filters.type === type ? "all" : type }, "push")}
            />
          ))}
          {options.hasMyServices && (
            <FilterChip label={t("filters.onMyServices")} selected={filters.mine} onClick={() => set({ mine: !filters.mine })} />
          )}
          {quickServices.map((service) => (
            <FilterChip
              key={service.id}
              label={service.name}
              selected={filters.services.includes(service.id)}
              onClick={() => set({ services: toggle(filters.services, service.id) })}
            />
          ))}
        </div>
        {sortable && <SortMenu sort={filters.sort} onSort={(sort) => set({ sort })} />}
        {/* Grid, Cards, or Single, outside the part that scrolls (DS 4.1.25). The default stays out of the URL. */}
        {defaultLayout && (
          <ViewModeToggle
            value={filters.layout ?? defaultLayout}
            onValueChange={(layout) => set({ layout: layout === defaultLayout ? null : layout })}
          />
        )}
      </div>
      {/* The count is a live region, so it's always here; it shows only with filters on. */}
      <div className={cn("flex items-center justify-between gap-3", !filtered && "sr-only")}>
        <p role="status" className="text-caption text-muted tabular-nums">
          {filtered ? resultLabel : ""}
        </p>
        {filtered && (
          <Button variant="ghost" size="sm" onClick={clear} className="-me-3">
            {t("filters.clearAll")}
          </Button>
        )}
      </div>
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t("filters.sheetTitle")}
        footer={
          <div className="flex items-center gap-3">
            {filtered && (
              <Button variant="ghost" size="lg" onClick={clear}>
                {t("filters.clearAll")}
              </Button>
            )}
            <Button variant="primary" size="lg" fullWidth onClick={() => setSheetOpen(false)}>
              {t("filters.showResults", { results: resultLabel })}
            </Button>
          </div>
        }
      >
        <AllFilters filters={filters} options={options} onChange={onChange} />
      </Sheet>
    </div>
  );
}

function SortMenu({ sort, onSort }: { sort: Sort; onSort: (sort: Sort) => void }) {
  const sorts: Sort[] = ["newest", "vouched"];
  const label = t("filters.sortLabel", { sort: sortLabel(sort) });
  return (
    <Menu
      label={label}
      align="end"
      items={sorts.map((value) => ({
        label: sortLabel(value),
        ...(value === sort ? { icon: "vouched" as const } : {}),
        onSelect: () => onSort(value),
      }))}
      trigger={(props) => (
        // The ghost sm button's look (DS 4.1.1), tighter beside its caret.
        <button
          type="button"
          {...props}
          aria-label={label}
          className="relative -me-2 inline-flex h-8 shrink-0 items-center gap-1 rounded-control px-2 text-label font-semibold text-default transition duration-fast ease-standard before:absolute before:inset-x-0 before:-inset-y-1.5 hover:bg-surface-hover active:bg-surface-pressed fc-edge"
        >
          {sortLabel(sort)}
          <Icon name="switcher" size={16} />
        </button>
      )}
    />
  );
}

function SheetSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-label-caps text-muted">{title}</h3>
        {hint && <p className="text-caption text-muted">{hint}</p>}
      </div>
      <div className="flex flex-wrap gap-x-2 gap-y-3">{children}</div>
    </section>
  );
}

/**
 * Everything in the Filters sheet, in the order people decide (v1.9.0):
 * what kind of thing, where they can watch it, whose word they trust, the
 * mood, and how much time they have; then what's left of their own.
 * Every kind toggles: tapping the picked one again turns it off.
 */
function AllFilters({ filters, options, onChange }: { filters: Filters; options: FilterOptions; onChange: FilterChange }) {
  const set = (next: Partial<Filters>, history: "push" | "replace" = "replace") => onChange({ ...filters, ...next }, history);
  const people = options.people ?? [];
  return (
    <div className="flex flex-col gap-8">
      <SheetSection title={t("filters.typeLabel")}>
        {TYPES.map((type) => (
          <FilterChip
            key={type}
            label={typeName(type)}
            selected={filters.type === type}
            onClick={() => set({ type: filters.type === type ? "all" : type }, "push")}
          />
        ))}
      </SheetSection>
      <SheetSection title={t("filters.services")}>
        {options.hasMyServices !== undefined &&
          (options.hasMyServices ? (
            <FilterChip label={t("filters.onMyServices")} selected={filters.mine} onClick={() => set({ mine: !filters.mine })} />
          ) : (
            <TextLink href="/you/settings/services">{t("filters.pickServices")}</TextLink>
          ))}
        {options.services.length === 0 ? (
          <p className="text-body text-muted">{t("filters.noServices")}</p>
        ) : (
          options.services.map((service) => (
            <FilterChip
              key={service.id}
              label={service.name}
              count={service.count}
              selected={filters.services.includes(service.id)}
              onClick={() => set({ services: toggle(filters.services, service.id) })}
            />
          ))
        )}
      </SheetSection>
      {people.length > 1 && (
        <SheetSection title={t("filters.people")}>
          {people.map((person) => (
            <FilterChip
              key={person.id}
              label={person.name}
              count={person.count}
              selected={filters.people.includes(person.id)}
              onClick={() => set({ people: toggle(filters.people, person.id) })}
            />
          ))}
        </SheetSection>
      )}
      {options.genres.length > 0 && (
        <SheetSection title={t("filters.genres")}>
          {options.genres.map((genre) => (
            <FilterChip
              key={genre.name}
              label={genre.name}
              count={genre.count}
              selected={filters.genres.includes(genre.name)}
              onClick={() => set({ genres: toggle(filters.genres, genre.name) })}
            />
          ))}
        </SheetSection>
      )}
      <SheetSection title={t("filters.length")} hint={t("filters.lengthHint")}>
        {LENGTHS.map((length) => (
          <FilterChip
            key={length}
            label={lengthName(length)}
            selected={filters.length === length}
            onClick={() => set({ length: filters.length === length ? null : length })}
          />
        ))}
      </SheetSection>
      {options.groups && options.groups.length > 0 && (
        <SheetSection title={t("filters.groups")}>
          {options.groups.map((group) => (
            <FilterChip
              key={group.id}
              label={group.name}
              selected={filters.groups.includes(group.id)}
              onClick={() => set({ groups: toggle(filters.groups, group.id) })}
            />
          ))}
        </SheetSection>
      )}
      {options.canHideMine && (
        <SheetSection title={t("filters.yourRecs")}>
          <FilterChip label={t("filters.hideMine")} selected={filters.hideMine} onClick={() => set({ hideMine: !filters.hideMine })} />
        </SheetSection>
      )}
    </div>
  );
}
