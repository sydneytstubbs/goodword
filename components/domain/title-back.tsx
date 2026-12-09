"use client";

import { useRouter } from "next/navigation";
import { backIfHistory } from "@/lib/history";
import { t } from "@/lib/messages";
import { Icon } from "../icon";

// Back, floating on the title page's poster (DS 5.7, v3.6.0): a 44px circle on
// the raised surface, so it reads over any poster. From a fresh tab, it goes
// to `href`.
export function TitleBack({ href = "/home" }: { href?: string }) {
  const router = useRouter();
  return (
    <a
      href={href}
      onClick={(e) => backIfHistory(e, () => router.back())}
      aria-label={t("title.back")}
      className="grid size-target place-items-center rounded-pill bg-surface-raised text-default shadow-sm transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed fc-edge"
    >
      <Icon name="back" size={24} />
    </a>
  );
}
