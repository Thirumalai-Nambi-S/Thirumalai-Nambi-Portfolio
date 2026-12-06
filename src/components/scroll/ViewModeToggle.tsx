"use client";

import styles from "./scroll.module.scss";
import { useViewMode } from "@/contexts/ViewModeContext";

/** Home-page switch: tab-by-tab navigation (default) or one continuous scrolling page. */
export function ViewModeToggle() {
  const { mode, setMode, scrollToSection } = useViewMode();

  const choose = (m: "tabs" | "scroll") => {
    if (m === mode) return;
    setMode(m);
    if (m === "scroll") {
      // give the sections a moment to mount, then glide into the first one
      setTimeout(() => scrollToSection("about"), 350);
    }
  };

  return (
    <div className={styles.toggleWrap}>
      <span className={styles.toggleLabel}>Browse as</span>
      <div className={styles.toggle} role="group" aria-label="Portfolio view mode">
        <button
          type="button"
          className={mode === "tabs" ? styles.toggleOn : ""}
          aria-pressed={mode === "tabs"}
          onClick={() => choose("tabs")}
        >
          Tabs
        </button>
        <button
          type="button"
          className={mode === "scroll" ? styles.toggleOn : ""}
          aria-pressed={mode === "scroll"}
          onClick={() => choose("scroll")}
        >
          Full scroll
        </button>
      </div>
    </div>
  );
}
