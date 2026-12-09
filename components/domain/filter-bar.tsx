"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { activeCount, clearFilters, isFiltered, toggle, type Filters, type Length, type Sort } from "@/lib/good-words/filters";
import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { Button } from "../ui/button";
import { ChipButton, FilterChip, RemovableChip } from "../ui/chip";
import { Menu } from "../ui/menu";
import { Sheet } from "../ui/sheet";
import { TextLink } from "../ui/text-link";
import type { Group, Person, Service } from "./types";

// The list's filter bar (DS 5.6, PRD F5.4, v1.9.0). One quiet row that
// scrolls sideways on phones: Filters (an icon chip opening everything, in a
// sheet, with how many are on), then the filters people reach for most as
// chips: On my services, Movies, Shows, and the three most common services.
// Sort sits apart at the end of the row. Anything picked in the sheet that
// the row doesn't show appears below as a chip you can take off, with the
// result count and Clear all. Filters apply at once; OR within a kind and
// AND across kinds.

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
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const filtered = isFiltered(filters);
  const count = activeCount(filters);
  const set = (next: Partial<Filters>, history: "push" | "replace" = "replace") => onChange({ ...filters, ...next }, history);
  const clear = () => onChange(clearFilters(filters), "replace");

  // The most common services, plus any picked one that isn't among them.
  const quickServices = options.services.filter((s, i) => i < QUICK_SERVICES || filters.services.includes(s.id));
  const quickIds = new Set(quickServices.map((s) => s.id));
  const serviceName = new Map(options.services.map((s) => [s.id, s.name]));
  const groupName = new Map((options.groups ?? []).map((g) => [g.id, g.name]));
  const personName = new Map((options.people ?? []).map((p) => [p.id, p.name]));
  // Filters on that the row doesn't show.
  const removable: Array<{ key: string; label: string; remove: () => void }> = [
    ...filters.services
      .filter((id) => !quickIds.has(id))
      .map((id) => ({ key: `s${id}`, label: serviceName.get(id) ?? "", remove: () => set({ services: toggle(filters.services, id) }) })),
    ...filters.people.map((id) => ({
      key: `r${id}`,
      label: t("filters.from", { name: personName.get(id) ?? "" }),
      remove: () => set({ people: toggle(filters.people, id) }),
    })),
    ...filters.genres.map((genre) => ({ key: `g${genre}`, label: genre, remove: () => set({ genres: toggle(filters.genres, genre) }) })),
    ...(filters.length ? [{ key: "length", label: lengthName(filters.length), remove: () => set({ length: null }) }] : []),
    ...filters.groups.map((id) => ({ key: `p${id}`, label: groupName.get(id) ?? "", remove: () => set({ groups: toggle(filters.groups, id) }) })),
    ...(filters.hideMine ? [{ key: "hideMine", label: t("filters.hideMine"), remove: () => set({ hideMine: false }) }] : []),
  ];

  return (
    <div
      role="group"
      aria-label={t("filters.barLabel")}
      className={cn(
        "sticky top-0 z-sticky -mx-4 flex flex-col gap-3 border-b bg-surface px-4 py-3 transition-colors duration-fast ease-standard",
        stuck ? "border-subtle" : "border-transparent",
      )}
    >
      <div className="flex items-center gap-2">
        <div className="-my-2 -ms-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-2 ps-4 pe-1 scrollbar-none">
          <ChipButton
            label={t("filters.filtersButton")}
            icon="filters"
            iconOnly
            count={count}
            countLabel={t("filters.filtersActive", { count })}
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(true)}
          />
          {options.hasMyServices && (
            <FilterChip label={t("filters.onMyServices")} selected={filters.mine} onClick={() => set({ mine: !filters.mine })} />
          )}
          {TYPES.map((type) => (
            <FilterChip
              key={type}
              label={typeName(type)}
              selected={filters.type === type}
              onClick={() => set({ type: filters.type === type ? "all" : type }, "push")}
            />
          ))}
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
      </div>
      {removable.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none">
          {removable.map((chip) => (
            <RemovableChip key={chip.key} label={chip.label} removeLabel={t("filters.remove", { name: chip.label })} onRemove={chip.remove} />
          ))}
        </div>
      )}
      <div className={cn("flex min-h-6 items-center gap-3", !filtered && "sr-only")}>
        <p role="status" className="text-label font-medium text-muted tabular-nums">
          {filtered ? resultLabel : ""}
        </p>
        {filtered && (
          <button
            type="button"
            onClick={clear}
            className="relative inline-flex items-center text-label font-medium text-default underline underline-offset-3 before:absolute before:-inset-x-2 before:-inset-y-2.5 hover:text-action-text"
          >
            {t("filters.clearAll")}
          </button>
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
              {resultLabel}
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
  return (
    <Menu
      label={t("filters.sortLabel", { sort: sortLabel(sort) })}
      items={sorts.map((value) => ({
        label: sortLabel(value),
        ...(value === sort ? { icon: "vouched" as const } : {}),
        onSelect: () => onSort(value),
      }))}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={t("filters.sortLabel", { sort: sortLabel(sort) })}
          className="-me-2 inline-flex min-h-target shrink-0 items-center gap-1 rounded-control px-2 text-label font-medium text-muted transition duration-fast ease-standard hover:bg-surface-hover hover:text-default active:bg-surface-pressed"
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
            <TextLink href="/you/settings#services">{t("filters.pickServices")}</TextLink>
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
