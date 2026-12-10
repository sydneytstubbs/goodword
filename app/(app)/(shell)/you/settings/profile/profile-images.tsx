"use client";

import { useRef, useState } from "react";
import { ImageCropSheet } from "@/components/domain/image-crop-sheet";
import { ProfileCover } from "@/components/domain/profile-cover";
import { Avatar, type Person } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { t } from "@/lib/messages";
import { removeProfileImage, saveProfileImage } from "@/lib/profile-images/actions";
import { PROFILE_IMAGES, type ProfileImage } from "@/lib/profile-images/paths";
import type { ImageUrl } from "@/lib/profile-images/queries";
import { createClient } from "@/lib/supabase/client";

// Your photo and cover photo (PRD F1, DS 5.16), on Settings › Profile. Pick a
// picture, crop it in a sheet, and it uploads to your own folder; or remove
// it. A kind the database doesn't have yet (its migration hasn't run) isn't
// shown at all.

const MAX_BYTES = 15 * 1024 * 1024;
type Problem = "tooBig" | "unreadable" | "uploadFailed";

const COPY = {
  avatar: { heading: "profile.photo", choose: "profile.choose", change: "profile.change", remove: "profile.remove", hint: "profile.cropHint", saved: "profile.saved", removed: "profile.removed" },
  cover: { heading: "profile.cover", choose: "profile.chooseCover", change: "profile.changeCover", remove: "profile.removeCover", hint: "profile.coverCropHint", saved: "profile.coverSaved", removed: "profile.coverRemoved" },
} as const;

export function ProfileImages({ person, avatar, cover }: { person: Person; avatar: ImageUrl; cover: ImageUrl }) {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  // Which image the file picker is for, and what it picked.
  const [kind, setKind] = useState<ProfileImage>("avatar");
  const [picked, setPicked] = useState<ImageBitmap | null>(null);
  const [problem, setProblem] = useState<{ kind: ProfileImage; problem: Problem } | null>(null);
  const [busy, setBusy] = useState<ProfileImage | null>(null);

  function choose(next: ProfileImage) {
    setKind(next);
    fileRef.current?.click();
  }

  async function open(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    if (file.size > MAX_BYTES) return setProblem({ kind, problem: "tooBig" });
    // HEIC opens where the browser can read it (Safari); elsewhere it's "unreadable".
    const image = await createImageBitmap(file).catch(() => null);
    if (!image) return setProblem({ kind, problem: "unreadable" });
    setPicked(image);
  }

  async function use(jpeg: Blob | null) {
    setBusy(kind);
    const path = `${person.id}/${crypto.randomUUID()}.jpg`;
    const uploaded = jpeg
      ? await createClient()
          .storage.from(PROFILE_IMAGES[kind].bucket)
          .upload(path, jpeg, { contentType: "image/jpeg", cacheControl: "31536000" })
          .catch(() => ({ error: true }))
      : { error: true };
    const saved = !uploaded.error && (await saveProfileImage(kind, path).catch(() => false));
    setBusy(null);
    setPicked(null);
    if (!saved) return setProblem({ kind, problem: "uploadFailed" });
    showToast({ message: t(COPY[kind].saved) });
  }

  async function remove(which: ProfileImage) {
    setBusy(which);
    const removed = await removeProfileImage(which).catch(() => false);
    setBusy(null);
    showToast(
      removed
        ? { message: t(COPY[which].removed) }
        : { message: t("settings.didntSave"), action: { label: t("common.retry"), onAction: () => void remove(which) } },
    );
  }

  const controls = (which: ProfileImage, current: string | null) => (
    <>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" icon="photo" onClick={() => choose(which)} disabled={busy !== null}>
          {t(current ? COPY[which].change : COPY[which].choose)}
        </Button>
        {current && (
          <Button variant="ghost" onClick={() => void remove(which)} loading={busy === which && picked === null}>
            {t(COPY[which].remove)}
          </Button>
        )}
      </div>
      {problem?.kind === which && (
        <p role="alert" className="text-label text-danger">
          {t(`profile.${problem.problem}`)}
        </p>
      )}
    </>
  );

  return (
    <>
      {avatar !== undefined && (
        <section aria-labelledby="photo-heading" className="flex flex-col items-start gap-3">
          <h2 id="photo-heading" className="text-title-m text-default">
            {t(COPY.avatar.heading)}
          </h2>
          <Avatar person={person} size={80} decorative />
          {controls("avatar", avatar)}
        </section>
      )}
      {cover !== undefined && (
        <section aria-labelledby="cover-heading" className="flex flex-col items-start gap-3">
          <h2 id="cover-heading" className="text-title-m text-default">
            {t(COPY.cover.heading)}
          </h2>
          <p className="text-body text-muted">{t("profile.coverHint")}</p>
          {cover ? (
            <ProfileCover src={cover} />
          ) : (
            <div aria-hidden="true" className="aspect-3/1 w-full rounded-card bg-surface-sunken md:aspect-4/1" />
          )}
          {controls("cover", cover)}
        </section>
      )}
      {(avatar !== undefined || cover !== undefined) && <p className="text-caption text-muted">{t("profile.formats")}</p>}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void open(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <ImageCropSheet
        image={picked}
        shape={kind === "avatar" ? "circle" : "wide"}
        title={t(COPY[kind].heading)}
        hint={t(COPY[kind].hint)}
        busy={busy === kind}
        onUse={(jpeg) => void use(jpeg)}
        onPickAnother={() => fileRef.current?.click()}
        onClose={() => setPicked(null)}
      />
    </>
  );
}
