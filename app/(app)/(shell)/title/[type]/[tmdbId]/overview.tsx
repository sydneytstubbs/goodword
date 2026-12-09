"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";

// The overview, collapsed to three lines with More when it's longer, and Less
// to fold it again (DS 5.7, v3.6.0). The full text is always in the DOM, so
// screen readers and find-in-page get it all.
export function Overview({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    // Measured only while clamped; once it's been long enough to clamp, Less stays.
    if (!el || expanded) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded]);

  return (
    <div className="flex flex-col items-start gap-1">
      <p ref={ref} id={id} className={cn("text-body text-default", !expanded && "line-clamp-3")}>
        {text}
      </p>
      {overflows && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((open) => !open)}
          className="-mx-1 inline-flex min-h-target items-center rounded-control px-1 text-label font-semibold text-action-text hover:underline hover:underline-offset-3"
        >
          {expanded ? t("title.less") : t("title.more")}
        </button>
      )}
    </div>
  );
}
