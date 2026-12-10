import NextLink from "next/link";
import { t } from "@/lib/messages";
import { Icon } from "../icon";

// Breadcrumbs (DESIGN-SYSTEM.md 4.1.23), following NN/g: where the page sits,
// not where you came from. From 768px, the whole trail from Home, the current
// page last and not a link. On phones, only the page above, as one 44px link
// on one line, since a wrapped or squeezed trail is hard to read and to tap.

export type Crumb = { label: string; href: string };

export function Breadcrumbs({
  trail,
  current,
  label,
}: {
  /** From Home down to the page above this one. */
  trail: Crumb[];
  current: string;
  /** Landmark name; "Breadcrumb" by default (/styleguide gives each its own). */
  label?: string;
}) {
  const parent = trail.at(-1);
  if (!parent) return null;
  return (
    <nav aria-label={label ?? t("breadcrumbs.label")}>
      <NextLink
        href={parent.href}
        className="-ms-2 inline-flex min-h-target max-w-full items-center gap-1 rounded-control ps-1 pe-2 text-label font-medium text-muted transition duration-fast ease-standard hover:text-default md:hidden"
      >
        <Icon name="back" size={20} className="shrink-0" />
        <span className="truncate">
          <span className="sr-only">{t("breadcrumbs.backTo")} </span>
          {parent.label}
        </span>
      </NextLink>
      <ol className="hidden min-w-0 items-center gap-1 text-label md:flex">
        {trail.map((crumb) => (
          <li key={crumb.href} className="flex shrink-0 items-center gap-1">
            <NextLink
              href={crumb.href}
              className="inline-flex min-h-target items-center rounded-control text-muted underline-offset-3 transition duration-fast ease-standard hover:text-default hover:underline"
            >
              {crumb.label}
            </NextLink>
            <Icon name="forward" size={16} className="text-muted" />
          </li>
        ))}
        <li className="min-w-0">
          <span aria-current="page" className="block truncate font-medium text-default">
            {current}
          </span>
        </li>
      </ol>
    </nav>
  );
}
