# **Thirumalai Nambi's - Personal Portfolio**

This is the source code for my personal portfolio website.

## **Live Demo**
[Visit my portfolio](https://thirumalai-nambi-portfolio.netlify.app/)


## **Getting Started**

This project is built with [Next.js](https://nextjs.org) and styled using SCSS.

### **1. Clone the Repository**
```bash
git clone https://github.com/Thirumalai-Nambi-S/Thirumalai-Nambi-Portfolio.git
```

### **2. Install Dependencies**
```bash
npm install
```

### **3. Run the Development Server**
```bash
npm run dev
```

### **4. Edit Configurations**
Modify settings in:
```
src/app/resources/config
```

### **5. Customize Content**
Edit content in:
```
src/app/resources/content
```

### **6. Add Blog Posts & Projects**
Create `.mdx` files in:
```
src/app/blog/posts or src/app/work/projects
```

## **Features**

### **Design & UI**
- Fully responsive and optimized for all screen sizes.
- Dark mode support.
- Minimal and elegant design.

### **Gallery**
- Interactive masonry grid layout.
- Click-to-view full-screen images.
- Optimized image loading.

### **Performance & SEO**
- Metadata and Open Graph support.
- Fast page loading with Next.js optimizations.
- Lazy loading for images.

## **Deployment**

### **Deploy to Netlify**
1. Link your GitHub repository to Netlify.
2. Set the build command:
   ```bash
   npm run build
   ```
3. Set the publish directory to `.next`
4. Deploy and get your live URL.

## **Connect with Me**
- LinkedIn: [THIRUMALAI NAMBI S](https://www.linkedin.com/in/thirumalai-nambi-s-a94b7a29b/)
- GitHub: [THIRUMALAI NAMBI S](https://github.com/Thirumalai-Nambi-S)

## **License**
This project is licensed under the MIT License.

---

## Recent additions

- **Intro animation** — `src/components/intro/IntroSequence.tsx` (orb → bouncing dot → PORTFOLIO decode → particle portrait → glitch exit). Click, tap, Esc/Enter or "Skip intro" to skip. Change the portrait via `PORTRAIT`, timings via the constants at the top of the file.
- **Full-scroll view** — "Browse as: Tabs | Full scroll" switch on the home page (`src/components/scroll/`). Tabs stays the default; the choice lasts for the browser session. Each section has its own entrance (`VARIANTS` in `ScrollSections.tsx`, keyframes in `scroll.module.scss`).
- **Tab view entrances** — every tab page (About, Projects, Work, Gallery, Contact) now plays the same per-page entrance as the full-scroll view (`src/components/scroll/PageEntrance.tsx`, wired in `src/app/template.tsx`).
- **RavSan client project** — `content.js` (`work.freelance`) and `src/app/work/projects/ravsan-fashion-ecommerce-storefront.mdx`, with screenshot in `public/images/projects/`.

## Performance notes

What was slowing the site, and what changed:

- **Cursor glow** (`CursorSpotlight`): it was a 1600px layer with `blur()` + `mix-blend-mode: screen` that re-composited every frosted panel on each mouse move, and its animation loop never stopped. Now it has no blur/blend and the loop sleeps when the glow has caught up with the cursor.
- **Frosted-glass blur** (`backdrop-filter`): Projects had 84 live blurs (46 were tiny buttons), Gallery 26 (behind opaque photos). Now only large panels keep it (Projects 13, Gallery 5), at a lighter radius.
- **Looping animations** (`AnimationGovernor`): ~40 endless animations kept running off-screen. They now pause when scrolled out of view.
- **Videos / YouTube embeds** (`SmartImage`): they used to keep playing forever after first being seen. They now pause/unmount when far off-screen. Also removed a per-render layout read and a stray `body.style.overflow` write.
- **Heavy transitions**: removed full-page/section `filter: blur`, an animated `letter-spacing`, and the always-on blur on the portrait glow; the name shimmer now plays twice then rests.
- **Images**: gallery thumbnails go through the Next image optimiser; static media gets cache headers.
- **Lite mode** (`PerformanceGuard`): if the device can't hold ~30fps after the intro, the site switches itself to Lite (no glass blur, no cursor glow, loops frozen). Force it from the theme panel → Glass → Performance (Auto / Lite / Full), or set `localStorage["portfolio-perf"]` to `"lite"` / `"full"`.

**Round 2 (switching / scrolling):** removed the 1.1s whole-page colour cross-fade that ran on every tab switch (the tone now changes instantly, and in full-scroll view only once scrolling settles); large content cards (About, Work, Contact, newsletter, stat cards) no longer use a live backdrop blur; dropped the full-width blur under the header. The Gallery cards are back to the original bordered style.

> Tip: judge smoothness with `npm run preview` (production build). `npm run dev` is always slower — it compiles each page the first time you open it and runs React's extra development checks.

**Achievements tab:** the glitch entrance is gone. Each certificate now flies in from its own direction, tilts, overshoots slightly and settles with a light sweep, one after another (`MasonryGrid.tsx` + `Gallery.module.scss`, keyframes `assemble` / `sweep`). It replays when you scroll back to the grid.

> If you ever see "The final argument passed to useEffect changed size between renders" in `npm run dev`, it is a Fast Refresh leftover from files being replaced while the dev server was running. Stop the server, delete the `.next` folder and start it again.
