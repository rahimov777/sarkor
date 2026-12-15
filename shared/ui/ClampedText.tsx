"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";

/** Three lines, then «Бештар / Ещё» when the text really is longer. */
export function ClampedText({ text }: { text: string }) {
  const t = useTranslations("common.actions");
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    const observer = new ResizeObserver(() => setOverflows(el.scrollHeight > el.clientHeight + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded, text]);

  return (
    <div className="flex flex-col items-start gap-1.5">
      <p ref={ref} className={cn("w-full text-body wrap-break-word", !expanded && "line-clamp-3")}>
        {text}
      </p>
      {overflows && !expanded && (
        <button
          type="button"
          aria-expanded={false}
          onClick={() => setExpanded(true)}
          className="hit-44 rounded-[4px] text-[14px] leading-6 font-semibold text-primary-hover hover:text-primary-strong"
        >
          {t("more")}
        </button>
      )}
    </div>
  );
}
