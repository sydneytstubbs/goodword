"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast";
import { t } from "@/lib/messages";
import { saveName } from "./actions";

// Your name (PRD F1), on Settings › Profile. It saves on its button and
// confirms with a toast; a failed save offers Retry (DS 5.16).
export function NameForm({ name: initialName }: { name: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!name.trim()) {
      setError(t("settings.nameRequired"));
      return;
    }
    setError(null);
    setSaving(true);
    saveName(name)
      .catch(() => ({ ok: false as const, error: "failed" as const }))
      .then((result) => {
        setSaving(false);
        if (result.ok) {
          showToast({ message: t("settings.nameSaved") });
          // Everywhere else that shows your name catches up in the background.
          router.refresh();
        } else if (result.error === "nameRequired") setError(t("settings.nameRequired"));
        else showToast({ message: t("settings.didntSave"), action: { label: t("common.retry"), onAction: () => submit() } });
      });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col items-start gap-3">
      <TextField
        label={t("settings.name")}
        helper={t("settings.nameHint")}
        error={error ?? undefined}
        aria-invalid={error ? true : undefined}
        value={name}
        maxLength={30}
        autoComplete="nickname"
        onChange={(e) => {
          setName(e.target.value);
          // The error goes as soon as it's fixed (DS 5.9), not on blur, so
          // the button doesn't move out from under a click.
          if (error && e.target.value.trim()) setError(null);
        }}
        className="w-full"
      />
      <Button type="submit" variant="secondary" loading={saving}>
        {t("settings.saveName")}
      </Button>
    </form>
  );
}
