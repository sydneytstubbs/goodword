"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { t } from "@/lib/messages";

// Back, floating on the title page's poster (DS 5.7, v3.6.0): a 44px circle on
// the raised surface, so it reads over any poster. It returns to wherever you
// came from, as the conversation's Back does (PRD 6.2); from a fresh tab, Home.
export function TitleBack() {
  const router = useRouter();
  return (
    <a
      href="/home"
      onClick={(e) => {
        if (window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
      aria-label={t("title.back")}
      className="grid size-target place-items-center rounded-pill bg-surface-raised text-default shadow-sm transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed fc-edge"
    >
      <Icon name="back" size={24} />
    </a>
  );
}
