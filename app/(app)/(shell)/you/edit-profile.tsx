"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Avatar, type Person } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { TextLink } from "@/components/ui/text-link";
import { useToast } from "@/components/ui/toast";
import { removeAvatar, saveAvatar } from "@/lib/avatars/actions";
import { AVATAR_BUCKET } from "@/lib/avatars/paths";
import { t } from "@/lib/messages";
import { createClient } from "@/lib/supabase/client";

// Edit profile (PRD F2.4, DS 5.14): your photo. Pick one, move and zoom it
// inside the circle, and it's cropped square, resized to 512px, and saved as
// a JPEG on this device before it uploads; or remove it for initials. Your
// name and email stay in Settings.

const MAX_BYTES = 15 * 1024 * 1024;
const OUTPUT = 512;
/** The crop window, in CSS pixels (size-60). */
const VIEW = 240;
const MAX_ZOOM = 3;
const NUDGE = 8;

type Crop = { image: ImageBitmap; zoom: number; x: number; y: number };
type Problem = "tooBig" | "unreadable" | "uploadFailed" | null;

/** Scale that makes the image just cover the window at zoom 1. */
const cover = (image: ImageBitmap) => Math.max(VIEW / image.width, VIEW / image.height);

/** Keeps the image covering the window: no gaps at the edges. */
function clamp(crop: Crop): Crop {
  const scale = cover(crop.image) * crop.zoom;
  const minX = VIEW - crop.image.width * scale;
  const minY = VIEW - crop.image.height * scale;
  return { ...crop, x: Math.min(0, Math.max(minX, crop.x)), y: Math.min(0, Math.max(minY, crop.y)) };
}

function centered(image: ImageBitmap): Crop {
  const scale = cover(image);
  return { image, zoom: 1, x: (VIEW - image.width * scale) / 2, y: (VIEW - image.height * scale) / 2 };
}

/** Draws the crop at `size` pixels square. */
function draw(canvas: HTMLCanvasElement, crop: Crop, size: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ratio = size / VIEW;
  const scale = cover(crop.image) * crop.zoom * ratio;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(crop.image, crop.x * ratio, crop.y * ratio, crop.image.width * scale, crop.image.height * scale);
}

async function exportJpeg(crop: Crop): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT;
  canvas.height = OUTPUT;
  draw(canvas, crop, OUTPUT);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
}

export function EditProfile({ open, onClose, person, photo }: { open: boolean; onClose: () => void; person: Person; photo: string | null }) {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [problem, setProblem] = useState<Problem>(null);
  const [busy, setBusy] = useState(false);

  // The preview redraws as you move and zoom, at the screen's pixel density.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !crop) return;
    const size = Math.round(VIEW * window.devicePixelRatio);
    canvas.width = size;
    canvas.height = size;
    draw(canvas, crop, size);
  }, [crop]);

  function close() {
    setCrop(null);
    setProblem(null);
    onClose();
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    if (file.size > MAX_BYTES) return setProblem("tooBig");
    // HEIC opens where the browser can read it (Safari); elsewhere it's "unreadable".
    const image = await createImageBitmap(file).catch(() => null);
    if (!image) return setProblem("unreadable");
    setCrop(centered(image));
  }

  function zoomTo(zoom: number) {
    setCrop((c) => {
      if (!c) return c;
      // Zoom around the middle of the window.
      const k = zoom / c.zoom;
      return clamp({ ...c, zoom, x: VIEW / 2 - (VIEW / 2 - c.x) * k, y: VIEW / 2 - (VIEW / 2 - c.y) * k });
    });
  }

  const move = (dx: number, dy: number) => setCrop((c) => (c ? clamp({ ...c, x: c.x + dx, y: c.y + dy }) : c));

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    move(e.clientX - drag.current.x, e.clientY - drag.current.y);
    drag.current = { x: e.clientX, y: e.clientY };
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: [NUDGE, 0], ArrowRight: [-NUDGE, 0], ArrowUp: [0, NUDGE], ArrowDown: [0, -NUDGE] }[e.key];
    if (!step) return;
    e.preventDefault();
    move(step[0], step[1]);
  }

  async function use() {
    if (!crop) return;
    setBusy(true);
    setProblem(null);
    const blob = await exportJpeg(crop);
    const path = `${person.id}/${crypto.randomUUID()}.jpg`;
    const uploaded = blob
      ? await createClient()
          .storage.from(AVATAR_BUCKET)
          .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" })
          .catch(() => ({ error: true }))
      : { error: true };
    const saved = !uploaded.error && (await saveAvatar(path).catch(() => false));
    setBusy(false);
    if (!saved) return setProblem("uploadFailed");
    showToast({ message: t("profile.saved") });
    close();
  }

  async function remove() {
    setBusy(true);
    const removed = await removeAvatar().catch(() => false);
    setBusy(false);
    showToast(removed ? { message: t("profile.removed") } : { message: t("conversation.didntSave"), action: { label: t("common.retry"), onAction: remove } });
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={t("profile.title")}
      footer={
        crop ? (
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="lg" onClick={() => fileRef.current?.click()}>
              {t("profile.cancel")}
            </Button>
            <Button variant="primary" size="lg" fullWidth loading={busy} onClick={use}>
              {t("profile.use")}
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col items-center gap-6 py-2">
        {crop ? (
          <>
            <div
              tabIndex={0}
              role="img"
              aria-label={t("profile.cropHint")}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={onKeyDown}
              className="relative size-60 cursor-grab touch-none overflow-hidden rounded-pill bg-surface-sunken fc-edge active:cursor-grabbing"
            >
              <canvas ref={canvasRef} className="size-full" />
            </div>
            <p className="text-caption text-muted">{t("profile.cropHint")}</p>
            <label className="flex w-full max-w-60 flex-col gap-2 text-label font-medium text-default">
              {t("profile.zoom")}
              <input
                type="range"
                min={1}
                max={MAX_ZOOM}
                step={0.01}
                value={crop.zoom}
                onChange={(e) => zoomTo(Number(e.target.value))}
                className="min-h-target w-full text-action accent-current"
              />
            </label>
          </>
        ) : (
          <>
            <Avatar person={person} size={80} decorative />
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="secondary" icon="photo" onClick={() => fileRef.current?.click()} disabled={busy}>
                {photo ? t("profile.change") : t("profile.choose")}
              </Button>
              {photo && (
                <Button variant="ghost" onClick={remove} loading={busy}>
                  {t("profile.remove")}
                </Button>
              )}
            </div>
            <p className="text-caption text-muted">{t("profile.formats")}</p>
          </>
        )}
        {problem && (
          <p role="alert" className="text-label text-danger">
            {t(`profile.${problem}`)}
          </p>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {!crop && (
          <TextLink href="/you/settings" variant="standalone">
            {t("profile.nameHint")}
          </TextLink>
        )}
      </div>
    </Sheet>
  );
}
