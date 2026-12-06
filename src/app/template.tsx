"use client";

import { useEffect, useRef } from "react";
import styles from "./template.module.scss";
import { usePathname } from "next/navigation";
import { PageEntrance } from "@/components/scroll/PageEntrance";
import { TAB_VARIANTS } from "@/components/scroll/entrance";

export default function Template({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  // tab pages have their own entrance (see PageEntrance); the home page keeps the soft fade
  const hasEntrance = !!TAB_VARIANTS[(pathname ?? "").split("/")[1] ?? ""];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.animation = "none";
    // Force reflow
    void el.offsetHeight;
    el.style.animation = "";
  }, []);

  return (
    <div ref={ref} className={hasEntrance ? styles.pageNoAnim : styles.pageTransition}>
      <PageEntrance>{children}</PageEntrance>
    </div>
  );
}