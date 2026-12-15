"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { useToast } from "../ui/toast";
import type { Title } from "./types";

/**
 * Share a title (DS 4.2.2 home, v3.10.0): a round button floating on a Home
 * card's poster. It shares a picture: the poster with a small "Recommended by"
 * tag and your name, through the system share sheet, or downloads it where a browser
 * can't share pictures. Only your own name is on it, never a friend's.
 */

/** "the-night-ferry.png" */
const fileName = (name: string) =>
  `${
    name
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase() || "good-word"
  }.png`;

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ShareTitleButton({ title, className }: { title: Title; className?: string }) {
  const { showToast } = useToast();
  const image = useRef<Promise<File | null> | null>(null);
  // The finished picture, once it's here: Safari opens the share sheet only
  // when it's asked during the tap itself, not after waiting on the network
  // (v1.18.0), so the tap must find the picture ready.
  const ready = useRef<File | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  const prepare = () =>
    (image.current ??= fetch(`/api/share-image/${title.type}/${title.tmdbId}`)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        const file = blob ? new File([blob], fileName(title.name), { type: "image/png" }) : null;
        ready.current = file;
        if (!file) image.current = null;
        return file;
      })
      .catch(() => {
        image.current = null;
        return null;
      }));

  // Make the picture once the button is about to be seen, so it's ready
  // before anyone taps. Each title's picture is made at most once per visit.
  useEffect(() => {
    const el = button.current;
    if (!el || !title.tmdbId || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          void prepare();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per title
  }, [title.type, title.tmdbId]);

  // The picture alone: a title or text alongside it arrives as a second
  // message (or a caption) in the recipient's conversation.
  const shareFile = (file: File) => navigator.share({ files: [file] });

  function offer(file: File) {
    if (!navigator.canShare?.({ files: [file] })) {
      download(file);
      showToast({ message: t("shareTitle.saved") });
      return;
    }
    // Asked during the tap: no waiting before this call.
    shareFile(file).catch((error: unknown) => {
      // Dismissing the share sheet isn't an error. If the browser still wants a
      // fresh tap, the toast's Share is one.
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        showToast({ message: t("shareTitle.ready"), action: { label: t("shareTitle.share"), onAction: () => void shareFile(file).catch(() => {}) } });
      }
    });
  }

  async function share() {
    if (!title.tmdbId) return;
    if (ready.current) {
      offer(ready.current);
      return;
    }
    showToast({ message: t("shareTitle.preparing") });
    const file = await prepare();
    if (!file) {
      image.current = null;
      showToast({ message: t("shareTitle.failed"), action: { label: t("common.retry"), onAction: () => void share() } });
      return;
    }
    offer(file);
  }

  return (
    <button
      ref={button}
      type="button"
      onClick={share}
      onPointerDown={prepare}
      aria-label={t("shareTitle.label", { title: title.name })}
      className={cn(
        // 44px, on the poster's own colors, so it reads on any artwork.
        "grid size-11 place-items-center rounded-pill bg-surface-raised text-default shadow-md transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed motion-ok:active:scale-98 fc-edge",
        className,
      )}
    >
      <Icon name="shareOut" size={20} />
    </button>
  );
}
