import NextLink from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "../icon";

// Settings rows (DESIGN-SYSTEM.md 4.1.24): an index of settings, each row a
// link to a page that does one job, saying what's set so a glance answers
// most questions.

export function SettingsGroup({ id, heading, children }: { /** For the heading's id. */ id: string; heading?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={heading ? `${id}-heading` : undefined} className="flex flex-col gap-2">
      {heading && (
        <h2 id={`${id}-heading`} className="px-1 text-label-caps text-muted">
          {heading}
        </h2>
      )}
      <ul className="flex flex-col divide-y divide-subtle rounded-card border border-subtle bg-surface-raised fc-edge">{children}</ul>
    </section>
  );
}

export function SettingsRow({
  href,
  label,
  value,
  icon,
  leading,
  description,
}: {
  href: string;
  label: string;
  /** What's set now: "All on", "Netflix, Hulu, and 1 more". */
  value?: string;
  icon?: IconName;
  /** In place of the icon: the Profile row's avatar. */
  leading?: ReactNode;
  /** A second line under the label (the Profile row's). */
  description?: string;
}) {
  return (
    // Rounded with the group, so a row's hover fills its corners; the focus ring sits inside.
    <li className="overflow-hidden first:rounded-t-card last:rounded-b-card">
      <NextLink
        href={href}
        className="flex min-h-14 items-center gap-3 px-4 py-2 transition duration-fast ease-standard hover:bg-surface-hover focus-visible:-outline-offset-2 active:bg-surface-pressed"
      >
        {leading ?? (icon && <Icon name={icon} size={20} className="shrink-0 text-muted" />)}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={description ? "text-body-strong text-default" : "text-body text-default"}>{label}</span>
          {description && <span className="text-caption text-muted">{description}</span>}
        </span>
        {value && (
          <span className="max-w-1/2 truncate text-body text-muted">
            <span className="sr-only">, </span>
            {value}
          </span>
        )}
        <Icon name="forward" size={20} className="shrink-0 text-muted" />
      </NextLink>
    </li>
  );
}
