"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "./scroll.module.scss";
import { SCROLL_SECTIONS, SectionId, useViewMode } from "@/contexts/ViewModeContext";
import { TAB_VARIANTS, tagBlocks } from "./entrance";

export interface ScrollSectionItem {
  id: Exclude<SectionId, "home">;
  label: string;
  /** Pre-rendered server content of the matching page. */
  node: React.ReactNode;
}

const VARIANTS = TAB_VARIANTS;

function Section({ item }: { item: ScrollSectionItem }) {
  const ref = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const { setActiveSection } = useViewMode();
  const variant = VARIANTS[item.id] ?? "rise";

  // Tag the section's content blocks so each one can fly in from outside the window.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const tag = () => {
      tagBlocks(body, variant);
    };
    tag();
    // content such as the project grid mounts a little later — re-tag once
    const t = setTimeout(tag, 600);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    // enter: as soon as the section reaches the visible area
    const enter = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          setActiveSection(item.id);
        }
      },
      { rootMargin: "0px 0px -14% 0px", threshold: 0 },
    );
    // leave: only once it is completely off-screen, so it can play again next time
    const leave = new IntersectionObserver(([e]) => !e.isIntersecting && setShown(false), {
      threshold: 0,
    });
    enter.observe(el);
    leave.observe(el);
    return () => {
      enter.disconnect();
      leave.disconnect();
    };
  }, [item.id, setActiveSection]);

  return (
    <section
      ref={ref}
      id={`section-${item.id}`}
      className={styles.section}
      data-variant={variant}
      data-shown={shown ? "true" : "false"}
      aria-label={item.label}
    >
      <div ref={bodyRef} className={styles.sectionBody}>
        {item.node}
      </div>
    </section>
  );
}

/** Renders every tab's page one after another — only while "Full scroll" is on. */
export function ScrollSections({ sections }: { sections: ScrollSectionItem[] }) {
  const { mode, setActiveSection, scrollToSection, setMode, activeSection } = useViewMode();

  // The hero counts as "home" whenever no other section has been reached.
  useEffect(() => {
    if (mode !== "scroll") return;
    const onScroll = () => {
      if (window.scrollY < 200) setActiveSection("home");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mode, setActiveSection]);

  if (mode !== "scroll") return null;

  const all = [{ id: "home", label: "Home" }, ...sections.map(({ id, label }) => ({ id, label }))];

  return (
    <>
      <div className={styles.sections}>
        {sections.map((s) => (
          <Section key={s.id} item={s} />
        ))}
      </div>

      <nav className={styles.rail} aria-label="Page sections">
        {all.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`${styles.railDot} ${activeSection === s.id ? styles.railActive : ""}`}
            onClick={() => scrollToSection(s.id as SectionId)}
            aria-label={`Go to ${s.label}`}
            aria-current={activeSection === s.id ? "true" : undefined}
          >
            <span>{s.label}</span>
          </button>
        ))}
        <button type="button" className={styles.railExit} onClick={() => { setMode("tabs"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          Back to tabs
        </button>
      </nav>
    </>
  );
}

export { SCROLL_SECTIONS };
