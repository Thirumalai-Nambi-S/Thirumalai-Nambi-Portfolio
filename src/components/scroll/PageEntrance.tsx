"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./scroll.module.scss";
import { TAB_VARIANTS, tagBlocks } from "./entrance";

/**
 * Tab view: each page arrives with its own entrance (the same set used by the
 * full-scroll view) and its content blocks fly in from outside the window.
 * The home page keeps its hero animation.
 */
export function PageEntrance({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const variant = TAB_VARIANTS[(pathname ?? "").split("/")[1] ?? ""];
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(!variant);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !variant) return;
    tagBlocks(el, variant);
    // content mounted lazily (e.g. the project grid) gets tagged a moment later
    const late = setTimeout(() => tagBlocks(el, variant), 600);
    // let the hidden start-state paint once, then play the entrance
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setShown(true));
    });
    const fallback = setTimeout(() => setShown(true), 1200);
    return () => {
      clearTimeout(late);
      clearTimeout(fallback);
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [variant]);

  if (!variant) return <>{children}</>;

  return (
    <div
      ref={ref}
      className={styles.section}
      data-variant={variant}
      data-shown={shown ? "true" : "false"}
      style={{ scrollMarginTop: 0 }}
    >
      {children}
    </div>
  );
}
