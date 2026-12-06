"use client";

import { useEffect } from "react";

export type PerfPref = "auto" | "lite" | "full";
const KEY = "portfolio-perf";
const AUTO_KEY = "portfolio-perf-auto";
const EVENT = "portfolio-perf-change";

export function getPerfPref(): PerfPref {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "lite" || v === "full") return v;
  } catch {}
  return "auto";
}

export function setPerfPref(p: PerfPref) {
  try {
    if (p === "auto") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, p);
    sessionStorage.removeItem(AUTO_KEY);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

const html = () => document.documentElement;
const setLite = (on: boolean) => {
  if (on) html().setAttribute("data-perf", "lite");
  else html().removeAttribute("data-perf");
};

/** Median ms-per-frame over `frames` animation frames (null if the tab was hidden). */
function sampleFrames(frames: number): Promise<number | null> {
  return new Promise((resolve) => {
    const dts: number[] = [];
    let last = 0;
    let raf = 0;
    const step = (t: number) => {
      if (document.hidden) return resolve(null);
      if (last) dts.push(t - last);
      last = t;
      if (dts.length >= frames) {
        dts.sort((a, b) => a - b);
        return resolve(dts[Math.floor(dts.length / 2)]);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    setTimeout(() => {
      cancelAnimationFrame(raf);
      resolve(null);
    }, 6000);
  });
}

/**
 * Smoothness safety net.
 *  - Auto (default): once the intro is over, the real frame rate is measured at
 *    rest and again during the first scroll. If the device can't hold ~30fps,
 *    the site switches itself to "Lite" (no frosted-glass blur, no cursor glow,
 *    no looping decorations) so it stays fluid instead of stuttering.
 *  - Lite / Full can be forced from the theme panel (Glass tab → Performance).
 */
export function PerformanceGuard() {
  useEffect(() => {
    let cancelled = false;
    const cleanups: Array<() => void> = [];

    const run = () => {
      cleanups.splice(0).forEach((c) => c());
      const pref = getPerfPref();
      if (pref === "lite") return setLite(true);
      if (pref === "full") return setLite(false);

      // auto
      try {
        if (sessionStorage.getItem(AUTO_KEY) === "lite") return setLite(true);
      } catch {}
      const nav = navigator as Navigator & { deviceMemory?: number };
      if ((nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2)) {
        return setLite(true);
      }
      setLite(false);

      const decide = (ms: number | null, limit: number) => {
        if (cancelled || ms === null || getPerfPref() !== "auto") return false;
        if (ms > limit) {
          setLite(true);
          try {
            sessionStorage.setItem(AUTO_KEY, "lite");
          } catch {}
          return true;
        }
        return false;
      };

      const afterIntro = async () => {
        await new Promise((r) => setTimeout(r, 900));
        if (cancelled) return;
        if (decide(await sampleFrames(70), 36)) return;
        // second check: while actually scrolling
        const onScroll = async () => {
          window.removeEventListener("scroll", onScroll);
          decide(await sampleFrames(50), 40);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        cleanups.push(() => window.removeEventListener("scroll", onScroll));
      };

      if (html().getAttribute("data-intro") !== "playing") {
        afterIntro();
      } else {
        const mo = new MutationObserver(() => {
          if (html().getAttribute("data-intro") !== "playing") {
            mo.disconnect();
            afterIntro();
          }
        });
        mo.observe(html(), { attributes: true, attributeFilter: ["data-intro"] });
        cleanups.push(() => mo.disconnect());
      }
    };

    run();
    window.addEventListener(EVENT, run);
    return () => {
      cancelled = true;
      window.removeEventListener(EVENT, run);
      cleanups.forEach((c) => c());
    };
  }, []);

  return null;
}
