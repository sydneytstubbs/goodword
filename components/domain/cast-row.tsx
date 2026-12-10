"use client";

import { useState } from "react";
import { t } from "@/lib/messages";
import { headshotSrc, headshotSrcSet } from "@/lib/tmdb/images";
import type { CastMember } from "@/lib/tmdb/normalize";

// Cast (PRD F16.12, DESIGN-SYSTEM.md 4.2.20): the top billed actors in a row
// that scrolls sideways, each a small 2:3 headshot with their name and the
// character. With no photo, or one that fails to load, their initials sit on
// a neutral fill. Names are text, not links: there are no person pages.

function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0] ? Array.from(parts[0])[0] : "";
  const last = parts.length > 1 ? Array.from(parts[parts.length - 1])[0] : "";
  return `${first}${last}`.toLocaleUpperCase("en");
}

function Headshot({ member }: { member: CastMember }) {
  const [failed, setFailed] = useState(false);
  const show = member.profile_path && !failed;
  return (
    <div className="relative aspect-2/3 w-full overflow-hidden rounded-poster bg-surface-sunken">
      {show ? (
        // TMDB serves its own size variants (DS 9), so next/image isn't needed here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={headshotSrc(member.profile_path!)}
          srcSet={headshotSrcSet(member.profile_path!)}
          sizes="88px"
          alt=""
          width={185}
          height={278}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          ref={(img) => {
            if (img?.complete && img.currentSrc && img.naturalWidth === 0) setFailed(true);
          }}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-title-m text-muted">
          {initials(member.name)}
        </span>
      )}
    </div>
  );
}

export function CastRow({ cast }: { cast: CastMember[] }) {
  return (
    // Scrolls sideways inside the column. The scroller takes focus so the row
    // can be scrolled from the keyboard (WCAG 2.1.1); each entry reads "Name, as Character".
    <div role="region" aria-label={t("titleCast.listLabel")} tabIndex={0} className="-mx-4 snap-x overflow-x-auto px-4 pb-2">
      <ul className="flex gap-3">
      {cast.map((member) => (
        <li key={member.id} className="flex w-22 shrink-0 snap-start flex-col gap-2">
          <Headshot member={member} />
          <div className="flex flex-col gap-0.5">
            <span className="line-clamp-2 text-label font-medium text-default">{member.name}</span>
            {member.character && (
              <span className="line-clamp-2 text-caption text-muted">
                <span className="sr-only">{t("titleCast.as")} </span>
                {member.character}
              </span>
            )}
          </div>
        </li>
      ))}
      </ul>
    </div>
  );
}
