"use client";

import { useRef, useState } from "react";
import { ImageCropSheet } from "@/components/domain/image-crop-sheet";
import { ProfileCover } from "@/components/domain/profile-cover";
import { Avatar, type Person } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { t } from "@/lib/messages";
import { removeProfileImage, saveProfileImage } from "@/lib/profile-images/actions";
import {
  COVER_DESIGNS,
  coverDesignLabelKey,
  coverDesignPreviewUrl,
  coverDesignUrl,
  type CoverDesign,
} from "@/lib/profile-images/cover-designs";
import { PROFILE_IMAGES, type ProfileImage } from "@/lib/profile-images/paths";
import type { ImageUrl } from "@/lib/profile-images/queries";
import { createClient } from "@/lib/supabase/client";

// Your photo and cover photo (PRD F1, DS 5.16), on Settings › Profile. Pick a
// picture, crop it in a sheet, and it uploads to your own folder; or remove
// it. A kind the database doesn't have yet (its migration hasn't run) isn't
// shown at all.

const MAX_BYTES = 15 * 1024 * 1024;

// A cover can also be a plain color (v1.11.0): one of the people tones,
// drawn at cover size on this device and saved like any cover photo.
const TONES = [
  { token: "--people-1", label: "profile.toneClay", className: "bg-people-1" },
  { token: "--people-2", label: "profile.toneOchre", className: "bg-people-2" },
  { token: "--people-3", label: "profile.toneMoss", className: "bg-people-3" },
  { token: "--people-4", label: "profile.tonePlum", className: "bg-people-4" },
] as const;

/** A 1500 × 500 JPEG in one tone, the size every cover is saved at. */
function toneCover(token: string): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1500;
  canvas.height = 500;
  const context = canvas.getContext("2d");
  const color = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (!context || !color) return Promise.resolve(null);
  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  return new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.9));
}
/** A design's full-size JPEG (v1.13.0), fetched to upload as your cover. */
function designCover(design: CoverDesign): Promise<Blob | null> {
  return fetch(coverDesignUrl(design))
    .then((response) => (response.ok ? response.blob() : null))
    .catch(() => null);
}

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
  // The design being saved, so its button can say so.
  const [design, setDesign] = useState<CoverDesign | null>(null);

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

  async function upload(jpeg: Blob | null, which: ProfileImage = kind) {
    setBusy(which);
    const path = `${person.id}/${crypto.randomUUID()}.jpg`;
    const uploaded = jpeg
      ? await createClient()
          .storage.from(PROFILE_IMAGES[which].bucket)
          .upload(path, jpeg, { contentType: "image/jpeg", cacheControl: "31536000" })
          .catch(() => ({ error: true }))
      : { error: true };
    const saved = !uploaded.error && (await saveProfileImage(which, path).catch(() => false));
    setBusy(null);
    setPicked(null);
    if (!saved) return setProblem({ kind: which, problem: "uploadFailed" });
    showToast({ message: t(COPY[which].saved) });
  }

  async function pickTone(token: string) {
    setProblem(null);
    void upload(await toneCover(token), "cover");
  }

  async function pickDesign(design: CoverDesign) {
    setProblem(null);
    setDesign(design);
    await upload(await designCover(design), "cover");
    setDesign(null);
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
        <section id="cover" aria-labelledby="cover-heading" className="flex scroll-mt-24 flex-col items-start gap-3">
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
          <div role="group" aria-labelledby="cover-designs" className="flex w-full flex-col gap-2">
            <p id="cover-designs" className="text-label text-muted">
              {t("profile.coverDesigns")}
            </p>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {COVER_DESIGNS.map((option) => (
                <li key={option}>
                  <button
                    type="button"
                    disabled={busy !== null}
                    aria-busy={design === option || undefined}
                    onClick={() => void pickDesign(option)}
                    aria-label={t("profile.coverDesign", { design: t(coverDesignLabelKey(option)) })}
                    className="group flex w-full flex-col gap-1 rounded-card text-start transition duration-fast ease-standard disabled:opacity-40 motion-ok:active:scale-98 fc-edge"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- a small static preview, already sized */}
                    <img
                      src={coverDesignPreviewUrl(option)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={480}
                      height={160}
                      className="aspect-3/1 w-full rounded-card border border-subtle object-cover group-hover:opacity-90"
                    />
                    <span aria-hidden="true" className="text-caption text-muted">
                      {t(coverDesignLabelKey(option))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div role="group" aria-labelledby="cover-tones" className="flex flex-col gap-2">
            <p id="cover-tones" className="text-label text-muted">
              {t("profile.coverTones")}
            </p>
            <div className="flex gap-2">
              {TONES.map((tone) => (
                <button
                  key={tone.token}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void pickTone(tone.token)}
                  aria-label={t("profile.coverTone", { tone: t(tone.label) })}
                  className={`size-11 rounded-pill ${tone.className} border border-subtle transition duration-fast ease-standard hover:opacity-90 disabled:opacity-40 motion-ok:active:scale-98 fc-edge`}
                />
              ))}
            </div>
          </div>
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
        onUse={(jpeg) => void upload(jpeg)}
        onPickAnother={() => fileRef.current?.click()}
        onClose={() => setPicked(null)}
      />
    </>
  );
}
