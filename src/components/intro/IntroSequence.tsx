"use client";

import React, { useEffect, useRef } from "react";
import styles from "./IntroSequence.module.scss";

/**
 * Opening animation (modelled on the reference clip):
 *   1. a glowing orb holding a "!"
 *   2. the "!" tilts, its stem melts away and the dot bounces across the screen,
 *      each landing decoding one letter of PORTFOLIO (scramble → lock)
 *   3. the word glitches, the subtitle fades in
 *   4. a cloud of dust swirls in and assembles a particle portrait above the word
 *   5. everything glitches / scatters away and reveals the site
 * Click, tap, Esc, Enter or "Skip" jumps straight to the exit.
 */

const WORD = "PORTFOLIO";
const NAME = "THIRUMALAI NAMBI S";
const NAV = ["ABOUT", "PROJECTS", "WORK", "GALLERY", "CONTACT"];
const PORTRAIT = "/images/Nambi-passport-nobg.png";
const SCRAMBLE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@?*";

// timeline (ms)
const HOP_START = 1250;
const HOP = 165;
const EXIT_AT = 6400;
const EXIT_LEN = 750;
const NAME_MS = 1100;

type P = { sx: number; sy: number; tx: number; ty: number; d: number; a: number; s: number; sw: number; ox: number; oy: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const IntroSequence: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    const root = rootRef.current!;
    const canvas = canvasRef.current!;
    const wordEl = wordRef.current!;
    const sub = subRef.current!;
    const nameEl = nameRef.current!;
    const hud = hudRef.current!;
    const letters = Array.from(wordEl.children) as HTMLSpanElement[];
    const html = document.documentElement;
    const prevBody = document.body.style.overflow;
    const prevHtml = html.style.overflow;

    // React StrictMode (dev) runs this effect twice — always start from a clean slate.
    letters.forEach((el, i) => {
      el.textContent = WORD[i];
      el.className = "";
    });
    wordEl.className = styles.word;
    sub.className = styles.sub;
    nameEl.className = styles.name;
    nameEl.textContent = NAME;
    hud.className = styles.hud;
    root.style.cssText = "";

    document.body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    html.setAttribute("data-intro", "playing");

    let raf = 0;
    let finished = false;
    let cancelled = false;
    const unlock = () => {
      document.body.style.overflow = prevBody;
      html.style.overflow = prevHtml;
    };
    // natural end (or skip / error): hide the overlay and give scrolling back
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      unlock();
      html.setAttribute("data-intro", "done");
      root.style.display = "none";
    };
    // Safety net: whatever happens, the page is scrollable again after 9.5s.
    const failsafe = setTimeout(finish, 9500);

    // Reduced motion: a quick fade, no choreography.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      letters.forEach((l) => l.classList.add(styles.on));
      sub.style.opacity = "1";
      root.style.transition = "opacity .5s";
      const t1 = setTimeout(() => (root.style.opacity = "0"), 500);
      const t2 = setTimeout(finish, 1000);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(failsafe);
        finished = true;
        unlock();
      };
    }

    const ctx = canvas.getContext("2d")!;
    let W = 0, H = 0, dpr = 1;
    let xs: number[] = [];
    let baseY = 0;
    let orbY = 0;
    let particles: P[] = [];
    let portraitReady = false;
    let photo: HTMLCanvasElement | null = null;
    let pRect = { x: 0, y: 0, w: 0, h: 0 };
    let burstX = 0, burstY = 0;
    let shift = 0; // lets Skip jump forward in time
    const locked: boolean[] = letters.map(() => false);
    const scrambleAt: number[] = letters.map(() => -1);
    let lastScr = 0;

    const layout = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      const rects = letters.map((l) => l.getBoundingClientRect());
      xs = rects.map((r) => r.left + r.width / 2);
      const wr = wordEl.getBoundingClientRect();
      baseY = wr.bottom - wr.height * 0.12;
      orbY = wr.top + wr.height / 2;
      burstX = W / 2;
      burstY = baseY;
      buildParticles();
    };

    // ── particle portrait ────────────────────────────────────────────
    const img = new Image();
    let imgLoaded = false;
    img.onload = () => {
      imgLoaded = true;
      buildParticles();
    };
    img.src = PORTRAIT;

    function buildParticles() {
      if (!imgLoaded || !xs.length) return;
      const wr = wordEl.getBoundingClientRect();
      const mobile = W < 700;
      const maxH = Math.max(120, wr.top + wr.height * 0.28 - 74);
      const ph = Math.min(maxH, H * (mobile ? 0.34 : 0.44), 460);
      const pw = ph * (img.naturalWidth / img.naturalHeight);
      const left = W / 2 - pw / 2;
      const top = wr.top + wr.height * 0.28 - ph;
      const step = mobile ? 3.4 : Math.max(2.6, ph / 150);
      const cw = Math.max(8, Math.round(pw / step));
      const ch = Math.max(8, Math.round(ph / step));
      const off = document.createElement("canvas");
      off.width = cw;
      off.height = ch;
      const oc = off.getContext("2d", { willReadFrequently: true })!;
      oc.drawImage(img, 0, 0, cw, ch);
      const data = oc.getImageData(0, 0, cw, ch).data;
      const out: P[] = [];
      // luminance map (transparent pixels count as 0)
      const L = new Float32Array(cw * ch);
      const vals: number[] = [];
      for (let i = 0; i < cw * ch; i++) {
        if (data[i * 4 + 3] < 140) continue;
        L[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
        vals.push(L[i]);
      }
      vals.sort((a, b) => a - b);
      const lo = vals[Math.floor(vals.length * 0.04)] ?? 0;
      const hi = vals[Math.floor(vals.length * 0.97)] ?? 1;
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const idx = y * cw + x;
          if (data[idx * 4 + 3] < 140) continue;
          // local mean → unsharp-mask style detail so eyes, glasses, beard and collar pop
          let sum = 0, n = 0;
          for (let dy = -2; dy <= 2; dy += 2)
            for (let dx = -2; dx <= 2; dx += 2) {
              const xx = x + dx, yy = y + dy;
              if (xx < 0 || yy < 0 || xx >= cw || yy >= ch) continue;
              sum += L[yy * cw + xx];
              n++;
            }
          const detail = L[idx] - sum / n;
          const l = clamp((L[idx] - lo) / (hi - lo) + detail * 2.2);
          if (Math.random() > 0.16 + 0.84 * Math.pow(l, 0.62)) continue;
          const tx = left + (x + 0.5) * step;
          const ty = top + (y + 0.5) * step;
          const fromBurst = Math.random() < 0.5;
          const ang = Math.random() * Math.PI * 2;
          const rad = fromBurst ? Math.random() * 90 : Math.max(W, H) * (0.4 + Math.random() * 0.6);
          out.push({
            sx: (fromBurst ? burstX : W / 2) + Math.cos(ang) * rad,
            sy: (fromBurst ? burstY : H / 2) + Math.sin(ang) * rad,
            tx,
            ty,
            d: Math.random() * 650,
            a: 0.3 + 0.7 * l,
            s: step * (0.55 + Math.random() * 0.4),
            sw: (Math.random() - 0.5) * 2,
            ox: (Math.random() - 0.5) * 2,
            oy: (Math.random() - 0.5) * 2,
          });
        }
      }
      particles = out;
      portraitReady = true;

      // faint real photo under the dust (rendered once: grayscale, slightly contrasty)
      pRect = { x: left, y: top, w: pw, h: ph };
      const pc = document.createElement("canvas");
      pc.width = Math.max(2, Math.round(pw));
      pc.height = Math.max(2, Math.round(ph));
      const pctx = pc.getContext("2d");
      if (pctx) {
        try {
          pctx.filter = "grayscale(1) contrast(1.2) brightness(1.15)";
        } catch {}
        pctx.drawImage(img, 0, 0, pc.width, pc.height);
        photo = pc;
      }
    }

    // ── letter decoding ──────────────────────────────────────────────
    const setLetter = (i: number, t: number) => {
      const el = letters[i];
      if (scrambleAt[i] < 0) return;
      const age = t - scrambleAt[i];
      if (age < 0) return;
      el.classList.add(styles.on);
      if (age >= 300) {
        if (!locked[i]) {
          locked[i] = true;
          el.textContent = WORD[i];
          el.classList.remove(styles.scr);
          el.classList.add(styles.lock);
        }
      } else {
        el.classList.add(styles.scr);
      }
    };

    // ── main loop ────────────────────────────────────────────────────
    const t0 = performance.now();
    let hudShown = false, subShown = false, wordFlick = false, wordOut = false;
    let nameDone = false;
    let lastNameTick = 0;

    const frame = (now: number) => {
      if (finished) return;
      try {
        draw(now);
      } catch (err) {
        console.error("Intro animation error — skipping intro", err);
        finish();
        return;
      }
      if (!finished) raf = requestAnimationFrame(frame);
    };

    const draw = (now: number) => {
      const t = now - t0 + shift;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const hopT = (i: number) => HOP_START + i * HOP;

      // scrambling letters
      if (now - lastScr > 45) {
        lastScr = now;
        letters.forEach((el, i) => {
          if (!locked[i] && scrambleAt[i] >= 0 && t >= scrambleAt[i] && t - scrambleAt[i] < 300) {
            el.textContent = SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];
          }
        });
      }
      letters.forEach((_, i) => {
        if (scrambleAt[i] < 0 && t >= hopT(i) + HOP) scrambleAt[i] = t;
        setLetter(i, t);
      });

      // your name decodes in under the word, left to right
      const nameStart = hopT(WORD.length - 1) + HOP + 150;
      if (t >= nameStart && !nameDone) {
        nameEl.classList.add(styles.nameOn);
        if (now - lastNameTick > 45 || t - nameStart > NAME_MS) {
          lastNameTick = now;
          const k = ((t - nameStart) / NAME_MS) * NAME.length;
          if (k >= NAME.length) {
            nameEl.textContent = NAME;
            nameDone = true;
          } else {
            let out = "";
            for (let i = 0; i < NAME.length; i++) {
              out += i < k || NAME[i] === " " ? NAME[i] : SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];
            }
            nameEl.textContent = out;
          }
        }
      }

      // 1 · orb with "!"
      const orbIn = ease(clamp(t / 600));
      const morph = clamp((t - 750) / 420);
      const lastLand = hopT(WORD.length - 1) + HOP;
      if (t < lastLand) {
        let bx = cx, by = orbY - 20;
        let bright = orbIn;
        let showBang = t < HOP_START;

        if (t >= HOP_START) {
          const i = clamp(Math.floor((t - HOP_START) / HOP), 0, WORD.length - 1);
          const u = clamp((t - hopT(i)) / HOP);
          const x0 = i === 0 ? cx : xs[i - 1];
          const y0 = i === 0 ? orbY - 20 : baseY;
          bx = x0 + (xs[i] - x0) * u;
          by = y0 + (baseY - y0) * u - 70 * 4 * u * (1 - u);
        }

        // glow
        const gr = (t < HOP_START ? 86 - morph * 42 : 38) * (0.92 + 0.08 * Math.sin(t / 90));
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, gr);
        g.addColorStop(0, `rgba(255,244,225,${0.85 * bright})`);
        g.addColorStop(0.35, `rgba(255,236,205,${0.28 * bright})`);
        g.addColorStop(1, "rgba(255,236,205,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, gr, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fff";
        if (showBang) {
          // "!" that tilts while its stem melts into the dot
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(-morph * 0.7);
          const stem = 40 * (1 - morph);
          if (stem > 1) {
            ctx.beginPath();
            ctx.arc(0, -stem - 7, 5, Math.PI, 0);
            ctx.arc(0, -7, 5, 0, Math.PI);
            ctx.closePath();
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(0, 4 * (1 - morph) , 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(bx, by, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2 · word glitch + subtitle + hud
      if (t >= lastLand && !wordFlick) {
        wordFlick = true;
        wordEl.classList.add(styles.flick);
      }
      if (t >= lastLand + 250 && !subShown) {
        subShown = true;
        sub.classList.add(styles.subOn);
      }
      if (t >= lastLand + 700 && !hudShown) {
        hudShown = true;
        hud.classList.add(styles.hudOn);
      }

      // 3 · particle portrait
      const dustStart = lastLand + 60;
      const exitQ = clamp((t - EXIT_AT) / EXIT_LEN);
      if (portraitReady && photo && t > dustStart + 1500) {
        const pa = clamp((t - dustStart - 1500) / 900) * 0.42 * (1 - exitQ);
        ctx.globalAlpha = pa;
        ctx.drawImage(photo, pRect.x, pRect.y, pRect.w, pRect.h);
        ctx.globalAlpha = 1;
      }
      if (portraitReady && t > dustStart) {
        const buckets: number[][] = [[], [], [], []];
        const dur = 1700;
        for (let k = 0; k < particles.length; k++) {
          const p = particles[k];
          const lt = t - dustStart - p.d;
          if (lt < 0) continue;
          const q = clamp(lt / dur);
          const e = easeInOut(q);
          const swirl = Math.sin(q * Math.PI) * 120 * p.sw;
          const dx = p.tx - p.sx, dy = p.ty - p.sy;
          const len = Math.hypot(dx, dy) || 1;
          let x = p.sx + dx * e + (-dy / len) * swirl;
          let y = p.sy + dy * e + (dx / len) * swirl;
          if (q >= 1) {
            // settled: subtle shimmer
            x = p.tx + Math.sin(t / 420 + k) * 0.5 * p.ox;
            y = p.ty + Math.cos(t / 380 + k) * 0.5 * p.oy;
          }
          if (exitQ > 0) {
            const ang = Math.atan2(p.ty - H * 0.4, p.tx - cx);
            const f = exitQ * exitQ * (260 + 340 * Math.abs(p.sw));
            x += Math.cos(ang) * f + p.ox * f * 0.4;
            y += Math.sin(ang) * f + p.oy * f * 0.4 - exitQ * 90;
          }
          const a = p.a * clamp(q * 3) * (1 - exitQ);
          const b = a > 0.75 ? 3 : a > 0.5 ? 2 : a > 0.28 ? 1 : 0;
          buckets[b].push(x, y, p.s);
        }
        const alphas = [0.3, 0.55, 0.8, 1];
        for (let b = 0; b < 4; b++) {
          ctx.fillStyle = `rgba(255,255,255,${alphas[b] * (1 - exitQ)})`;
          const arr = buckets[b];
          for (let n = 0; n < arr.length; n += 3) ctx.fillRect(arr[n], arr[n + 1], arr[n + 2], arr[n + 2]);
        }
      }

      // 4 · exit
      if (exitQ > 0) {
        if (!wordOut) {
          wordOut = true;
          wordEl.classList.add(styles.out);
          sub.classList.add(styles.subOut);
          nameEl.classList.add(styles.subOut);
        }
        root.style.opacity = String(1 - easeInOut(exitQ));
        root.style.transform = `scale(${1 + exitQ * 0.12})`;
        if (exitQ >= 1) {
          finish();
          return;
        }
      }
    };

    const start = () => {
      if (cancelled || finished) return;
      layout();
      raf = requestAnimationFrame(frame);
    };
    // wait for the display font so letter positions are measured correctly
    const fonts = (document as any).fonts;
    if (fonts?.ready) fonts.ready.then(start);
    else start();

    const onResize = () => layout();
    window.addEventListener("resize", onResize);

    skipRef.current = () => {
      const t = performance.now() - t0 + shift;
      if (t < EXIT_AT) shift += EXIT_AT - t;
      // make sure every letter reads PORTFOLIO right away
      nameEl.textContent = NAME;
      nameEl.classList.add(styles.nameOn);
      letters.forEach((el, i) => {
        locked[i] = true;
        scrambleAt[i] = 0;
        el.textContent = WORD[i];
        el.classList.add(styles.on, styles.lock);
        el.classList.remove(styles.scr);
      });
    };
    const onKey = (e: KeyboardEvent) => {
      if (["Escape", "Enter", " "].includes(e.key)) skipRef.current();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      cancelled = true;
      finished = true;
      cancelAnimationFrame(raf);
      clearTimeout(failsafe);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      unlock();
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.overlay} onClick={() => skipRef.current()} role="presentation">
      <div className={styles.vignette} />
      <canvas ref={canvasRef} className={styles.fx} aria-hidden="true" />

      <div ref={hudRef} className={styles.hud} aria-hidden="true">
        <span className={styles.hudName}>{NAME}</span>
        <span className={styles.hudNav}>
          {NAV.map((n) => (
            <i key={n}>{n}</i>
          ))}
        </span>
      </div>

      <div className={styles.stage}>
        <div ref={wordRef} className={styles.word} aria-label="Portfolio" role="img">
          {WORD.split("").map((c, i) => (
            <span key={i} aria-hidden="true">
              {c}
            </span>
          ))}
        </div>
        <div ref={nameRef} className={styles.name} aria-label="Thirumalai Nambi S">
          {NAME}
        </div>
        <p ref={subRef} className={styles.sub}>
          AI/ML Engineer <b>·</b> Data Scientist <b>·</b> Full-Stack Developer
        </p>
      </div>

      <button
        type="button"
        className={styles.skip}
        onClick={(e) => {
          e.stopPropagation();
          skipRef.current();
        }}
      >
        Skip intro ›
      </button>
    </div>
  );
};
