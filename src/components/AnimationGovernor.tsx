"use client";

import { useEffect } from "react";

/**
 * Pauses every endless CSS animation (orbits, shimmers, pulses, spinners…)
 * while its element is off-screen, and resumes it when it scrolls back in.
 *
 * Without this, the ~40 infinite animations on the site keep ticking —
 * restyling the page every frame — even when you can't see them. It needs no
 * changes to the individual components: it listens for `animationstart`,
 * picks out the infinite ones and watches their target with a single shared
 * IntersectionObserver.
 */
export function AnimationGovernor() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || !document.getAnimations) return;

    const watched = new WeakMap<Element, Set<Animation>>();
    const root = document.documentElement;
    const isLite = () => root.getAttribute("data-perf") === "lite";
    const all = new Set<Animation>();

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const anims = watched.get(e.target);
          if (!anims) continue;
          anims.forEach((a) => {
            try {
              if (e.isIntersecting && !isLite()) {
                if (a.playState === "paused") a.play();
              } else if (a.playState === "running") {
                a.pause();
              }
            } catch {}
          });
        }
      },
      { rootMargin: "80px" },
    );

    const register = (el: Element) => {
      let anims: Animation[] = [];
      try {
        anims = el.getAnimations();
      } catch {
        return;
      }
      for (const a of anims) {
        const eff = a.effect;
        if (!eff || (eff as KeyframeEffect).pseudoElement === undefined) continue;
        if (eff.getComputedTiming().iterations !== Infinity) continue;
        let set = watched.get(el);
        if (!set) {
          set = new Set();
          watched.set(el, set);
          io.observe(el);
        }
        set.add(a);
        all.add(a);
        if (isLite()) a.pause();
      }
    };

    // Lite mode: freeze every looping decoration; leaving it resumes the visible ones.
    const mo = new MutationObserver(() => {
      all.forEach((a) => {
        try {
          if (isLite()) a.pause();
          else if (a.playState === "paused") {
            const t = (a.effect as KeyframeEffect | null)?.target;
            if (t) {
              const r = t.getBoundingClientRect();
              if (r.bottom > -80 && r.top < window.innerHeight + 80) a.play();
            }
          }
        } catch {}
      });
    });
    mo.observe(root, { attributes: true, attributeFilter: ["data-perf"] });

    const onStart = (e: Event) => {
      if (e.target instanceof Element) register(e.target);
    };
    document.addEventListener("animationstart", onStart, true);
    // animations that were already running before this effect mounted
    document.getAnimations().forEach((a) => {
      const t = (a.effect as KeyframeEffect | null)?.target;
      if (t) register(t);
    });

    return () => {
      document.removeEventListener("animationstart", onStart, true);
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
