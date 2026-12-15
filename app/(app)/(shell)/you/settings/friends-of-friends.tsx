"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { t } from "@/lib/messages";
import { setFriendsOfFriends } from "./actions";

// Settings › Share my Recs › Friends of friends (PRD F16.13, v1.17.0): off by
// default. On lets people who share a friend with you see the Recs you share
// with friends, from that friend's profile. Saved at once, with Retry.
export function FriendsOfFriendsSwitch({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  const toggle = async (next: boolean) => {
    if (busy) return;
    setOn(next);
    setBusy(true);
    const ok = await setFriendsOfFriends(next).catch(() => false);
    setBusy(false);
    if (ok) {
      showToast({ message: t(next ? "settings.fofOn" : "settings.fofOff") });
      return;
    }
    setOn(!next);
    showToast({ message: t("settings.didntSave"), action: { label: t("common.retry"), onAction: () => toggle(next) } });
  };

  return (
    <section aria-labelledby="fof-heading" className="flex flex-col gap-2">
      <h2 id="fof-heading" className="text-title-m text-default">
        {t("settings.fofHeading")}
      </h2>
      <Switch id="friends-of-friends" label={t("settings.fofSwitch")} description={t("settings.fofHint")} checked={on} onCheckedChange={toggle} className="py-3" />
    </section>
  );
}
