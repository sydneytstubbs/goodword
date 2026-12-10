"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";

// The crop step for a profile image (DS 5.16, v3.10.0): drag and zoom the
// picture inside the frame (a circle for your photo, 3:1 for your cover),
// and it's cropped and resized on this device to a JPEG before it uploads.

export type CropShape = "circle" | "wide";

/** The frame on screen, in CSS pixels (size-60, or w-84 at 3:1, narrower on the smallest phones), and the file it makes. */
const SHAPES = {
  circle: { view: { width: 240, height: 240 }, output: { width: 512, height: 512 }, frame: "size-60 rounded-pill" },
  wide: { view: { width: 336, height: 112 }, output: { width: 1500, height: 500 }, frame: "aspect-3/1 w-84 rounded-card" },
} as const;

const MAX_ZOOM = 3;
const NUDGE = 8;

type Crop = { image: ImageBitmap; zoom: number; x: number; y: number };
type View = { width: number; height: number };

/** Scale that makes the image just cover the frame at zoom 1. */
const coverScale = (image: ImageBitmap, view: View) => Math.max(view.width / image.width, view.height / image.height);

/** Keeps the image covering the frame: no gaps at the edges. */
function clamp(crop: Crop, view: View): Crop {
  const scale = coverScale(crop.image, view) * crop.zoom;
  const minX = view.width - crop.image.width * scale;
  const minY = view.height - crop.image.height * scale;
  return { ...crop, x: Math.min(0, Math.max(minX, crop.x)), y: Math.min(0, Math.max(minY, crop.y)) };
}

function centered(image: ImageBitmap, view: View): Crop {
  const scale = coverScale(image, view);
  return { image, zoom: 1, x: (view.width - image.width * scale) / 2, y: (view.height - image.height * scale) / 2 };
}

/** Draws the crop onto a canvas `ratio` times the frame's size. */
function draw(canvas: HTMLCanvasElement, crop: Crop, view: View, ratio: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scale = coverScale(crop.image, view) * crop.zoom * ratio;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(crop.image, crop.x * ratio, crop.y * ratio, crop.image.width * scale, crop.image.height * scale);
}

function exportJpeg(crop: Crop, shape: CropShape): Promise<Blob | null> {
  const { view, output } = SHAPES[shape];
  const canvas = document.createElement("canvas");
  canvas.width = output.width;
  canvas.height = output.height;
  draw(canvas, crop, view, output.width / view.width);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
}

export function ImageCropSheet({
  image,
  shape,
  title,
  hint,
  busy = false,
  onUse,
  onPickAnother,
  onClose,
}: {
  /** The picture to crop; the sheet is open while there is one. */
  image: ImageBitmap | null;
  shape: CropShape;
  title: string;
  /** "Drag to move it. Only the circle shows." */
  hint: string;
  busy?: boolean;
  onUse: (jpeg: Blob | null) => void;
  onPickAnother: () => void;
  onClose: () => void;
}) {
  const { view, frame } = SHAPES[shape];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [crop, setCrop] = useState<Crop | null>(null);

  // A new picture starts centered and filling the frame.
  const [shown, setShown] = useState<ImageBitmap | null>(null);
  if (image !== shown) {
    setShown(image);
    setCrop(image ? centered(image, view) : null);
  }

  // The preview redraws as you move and zoom, at the screen's pixel density.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !crop) return;
    const ratio = window.devicePixelRatio;
    canvas.width = Math.round(view.width * ratio);
    canvas.height = Math.round(view.height * ratio);
    draw(canvas, crop, view, ratio);
  }, [crop, view]);

  function zoomTo(zoom: number) {
    setCrop((c) => {
      if (!c) return c;
      // Zoom around the middle of the frame.
      const k = zoom / c.zoom;
      const [cx, cy] = [view.width / 2, view.height / 2];
      return clamp({ ...c, zoom, x: cx - (cx - c.x) * k, y: cy - (cy - c.y) * k }, view);
    });
  }

  const move = (dx: number, dy: number) => setCrop((c) => (c ? clamp({ ...c, x: c.x + dx, y: c.y + dy }, view) : c));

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

  return (
    <Sheet
      open={image !== null}
      onClose={onClose}
      title={title}
      footer={
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="lg" onClick={onPickAnother} disabled={busy}>
            {t("profile.cancel")}
          </Button>
          <Button variant="primary" size="lg" fullWidth loading={busy} onClick={async () => onUse(crop ? await exportJpeg(crop, shape) : null)}>
            {t("profile.use")}
          </Button>
        </div>
      }
    >
      {crop && (
        <div className="flex flex-col items-center gap-6 py-2">
          <div
            tabIndex={0}
            role="img"
            aria-label={hint}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={onKeyDown}
            className={cn("relative max-w-full cursor-grab touch-none overflow-hidden bg-surface-sunken fc-edge active:cursor-grabbing", frame)}
          >
            <canvas ref={canvasRef} className="size-full" />
          </div>
          <p className="text-caption text-muted">{hint}</p>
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
        </div>
      )}
    </Sheet>
  );
}
