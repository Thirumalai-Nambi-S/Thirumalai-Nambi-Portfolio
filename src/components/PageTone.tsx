"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { toneForPath, TONES } from "@/app/resources/tones";
import { useThemeCustomizer } from "@/contexts/ThemeCustomizerContext";
import { useViewMode } from "@/contexts/ViewModeContext";

const SECTION_PATH: Record<string, string> = {
  home: "/",
  about: "/about",
  project: "/project",
  work: "/work",
  gallery: "/gallery",
  contact: "/contact",
};

/**
 * Applies the current colour tone to <html> (data-tone, plus the once-ui
 * brand / accent scales). In "Spectrum" (auto) mode every page gets its own
 * colour; picking any other theme in the Theme Studio locks one tone site-wide.
 */
export function PageTone() {
  const pathname = usePathname();
  const { settings } = useThemeCustomizer();
  const { mode, activeSection } = useViewMode();
  // In full-scroll mode the colour follows the section that is on screen.
  const effectivePath = mode === "scroll" && pathname === "/" ? SECTION_PATH[activeSection] : pathname;

  useEffect(() => {
    const apply = () => {
      const root = document.documentElement;
      const locked = settings.tone !== "auto" ? (TONES.tones as Record<string, any>)[settings.tone] : null;
      const tone = locked ?? toneForPath(effectivePath);
      root.setAttribute("data-tone", tone.tone);
      root.setAttribute("data-brand", tone.brand);
      root.setAttribute("data-accent", tone.accent);
    };
    // PERF: a tone change restyles the whole page. While gliding through the full-scroll
    // view, wait until the scroll settles instead of repainting mid-scroll.
    if (mode === "scroll" && pathname === "/") {
      const t = setTimeout(apply, 180);
      return () => clearTimeout(t);
    }
    apply();
  }, [effectivePath, settings.tone, mode, pathname]);

  return null;
}
