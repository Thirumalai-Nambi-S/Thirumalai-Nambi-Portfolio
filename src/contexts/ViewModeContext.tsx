"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type ViewMode = "tabs" | "scroll";

/** Ids of the sections that make up the full-scroll home page, in order. */
export const SCROLL_SECTIONS = ["home", "about", "project", "work", "gallery", "contact"] as const;
export type SectionId = (typeof SCROLL_SECTIONS)[number];

const STORAGE_KEY = "portfolio-view-mode";

interface ViewModeValue {
  mode: ViewMode;
  setMode: (m: ViewMode) => void;
  /** The section currently in view while in full-scroll mode. */
  activeSection: SectionId;
  setActiveSection: (s: SectionId) => void;
  scrollToSection: (id: SectionId) => void;
}

const ViewModeContext = createContext<ViewModeValue>({
  mode: "tabs",
  setMode: () => {},
  activeSection: "home",
  setActiveSection: () => {},
  scrollToSection: () => {},
});

/**
 * Holds the "Tabs" vs "Full scroll" choice. Tabs is ALWAYS the default; the
 * full-scroll choice is only remembered for the current browser session.
 */
export function ViewModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ViewMode>("tabs");
  const [activeSection, setActiveSection] = useState<SectionId>("home");

  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === "scroll") setModeState("scroll");
    } catch {}
  }, []);

  const setMode = useCallback((m: ViewMode) => {
    setModeState(m);
    setActiveSection("home");
    try {
      sessionStorage.setItem(STORAGE_KEY, m);
    } catch {}
  }, []);

  const scrollToSection = useCallback((id: SectionId) => {
    const el = document.getElementById(`section-${id}`);
    if (!el) return;
    const top = id === "home" ? 0 : el.getBoundingClientRect().top + window.scrollY - 84;
    window.scrollTo({ top, behavior: "smooth" });
  }, []);

  const value = useMemo(
    () => ({ mode, setMode, activeSection, setActiveSection, scrollToSection }),
    [mode, setMode, activeSection, scrollToSection],
  );

  return <ViewModeContext.Provider value={value}>{children}</ViewModeContext.Provider>;
}

export const useViewMode = () => useContext(ViewModeContext);
