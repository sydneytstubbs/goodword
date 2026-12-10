"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Settings was one long page until v1.10.0. Links to its old sections (in
// emails already sent, bookmarks) land on the page that has them now.
const MOVED: Record<string, string> = {
  account: "/you/settings/account",
  "your-data": "/you/settings/account",
  services: "/you/settings/services",
  notifications: "/you/settings/notifications",
  share: "/you/settings/sharing",
};

export function LegacySettingsHash() {
  const router = useRouter();
  useEffect(() => {
    const to = MOVED[window.location.hash.slice(1)];
    if (to) router.replace(to);
  }, [router]);
  return null;
}
