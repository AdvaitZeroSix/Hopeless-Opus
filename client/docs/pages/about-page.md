# About Page — Page Reference

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-11
> **Status**: Implemented (copy is placeholder until final content lands)
> **Classification**: client page reference
> **Summary**: The `/about` page: a scroll-driven, GSAP-animated showcase of Acumen and Hopeless Opus with 3D coverflow carousels for the core team, the organising team and the story realms, plus pinned chapter and phase sequences. All copy lives in one content module.
>
> **References — files this doc documents or depends on:**
> - Route: [`../../src/App.jsx`](../../src/App.jsx) (unchanged)
> - Page shell: [`../../src/pages/AboutUs.jsx`](../../src/pages/AboutUs.jsx)
> - Content / data: [`../../src/features/about/aboutContent.js`](../../src/features/about/aboutContent.js)
> - Shared Tailwind class strings: [`../../src/features/about/ui.js`](../../src/features/about/ui.js)
> - Sections: [`../../src/features/about/`](../../src/features/about/)
> - Images: [`../../src/story/cloudinaryAssetMap.json`](../../src/story/cloudinaryAssetMap.json)
> - Related docs: [home-page.md](./home-page.md)
>
> **Change log:**
> - 2026-10-11 AdvaitZeroSix — replaced the team tabs with two stacked carousels: Core Team, then Organising Team.
> - 2026-10-11 AdvaitZeroSix — team became a coverflow (name + fact) with Core / Organising tabs, moved above the realms; shared `Coverflow` component; fixed chapter I text disappearing after a mid-page reload.
> - 2026-10-11 AdvaitZeroSix — removed the hero background video.
> - 2026-10-11 AdvaitZeroSix — removed the Our Challenges (cards + stats) and finale portal sections.
> - 2026-10-11 AdvaitZeroSix — full overhaul: split into section components, content module, carousels, pinned scroll sequences. Styling is Tailwind utility classes only; every loop and effect is GSAP.

---

## 1. Overview

`AboutUs` renders these sections top to bottom. Each section is its own
component in `src/features/about/` and owns its animations. The page shell adds
the film grain, the brass scroll-progress thread at the top edge, and the
heading reveals.

| # | Component | What it does |
|---|---|---|
| 1 | `AboutHero` | Full-screen dark umber backdrop with a warm glow, ember particles, brass corner frame, char-by-char title (SplitText), pointer parallax, fades and zooms out on scroll. Hosts the `Navbar`. |
| 2 | `RuneRibbon` | Two crossed brass bands of scrolling words. Scroll velocity speeds them up and scroll direction reverses them. |
| 3 | `ChapterScroll` | "What is Acumen / Hopeless Opus". **Desktop:** pins and wipes each chapter's art over the last while the parchment copy swaps. **Mobile:** stacked reveals. |
| 4 | `TeamCarousel` | Two coverflows of portrait (3:4) cards, one below the other: **Core Team** first, then **Organising Team**. The caption is the person's name with one fact under it. Cards without a photo show a monogram. |
| 5 | `RealmCarousel` | Coverflow of story locations (16:10 cards); a blurred copy of the active image tints the section. |
| 6 | `PhaseJourney` | **Desktop:** pins and scrolls the phase cards horizontally with image parallax; a thread fills and lights a node per phase. **Mobile:** native swipe row with scroll snap. |

Shared pieces:

- `Coverflow`: the 3D carousel behind both the team and the realms. It supports
  drag/swipe, arrow keys, prev/next buttons, and tapping a side card to focus it.
  It autoplays every 4.8 s, but only while on screen and not hovered. Up to 10
  slides show dots, and the active dot fills over the interval; larger groups
  show an `07 / 40` counter with the same progress bar. Sizes are passed in as
  Tailwind classes (`slideClass`, `stageClass`, `frameClass`), so each section
  picks its own card shape.
- `SectionHeading`: kicker + gilded title + ornament.
- `EmberField`: canvas particles; animation frames run only while visible.

## 2. Editing content

**Change copy in [`aboutContent.js`](../../src/features/about/aboutContent.js) only.**
No component needs to change for:

- hero kicker / title / tagline, ribbon words, chapter text and images
- `realms` (carousel slides — add or remove freely), `phases`
- `team.core` and `team.organising`: lists of `{ name, fact, photo }`. `name`
  is the big caption, `fact` the line under it, and `photo` an image URL (leave
  it `''` for the monogram card). Currently placeholders, apart from the name
  "Sumeet".

Images are **keys into the story asset map**, not URLs. `img(key, width)`
adds a Cloudinary `w_<width>,c_limit` transform so the carousels never download
full-resolution backdrops. Avoid the boatsman and tribal-warrior PNGs: they have
a fake checkerboard "transparent" background baked in.

## 3. Styling rules

- **Tailwind utility classes only.** There is no stylesheet, `<style>` block,
  `style={{}}` object or `index.css` token for this page. Colors are arbitrary
  hex classes (`text-[#d6ae67]`), the same as `Navbar.jsx` and `Home.jsx`.
- Long class strings used in several sections (gilded text, parchment, brass
  roller, brass button) live in `features/about/ui.js`, the same pattern as
  `features/admin/ui.js`. Keep them as full literals so Tailwind can scan them.
- Anything that moves over time is GSAP: carousel slide placement, the ribbon
  loop, the gilded sheen, the scroll cue, caption fades and the
  autoplay dot. The one exception is Tailwind's built-in `animate-pulse`.
- Class names such as `about-reveal`, `about-gilded` or `about-progress` are
  **GSAP hooks only**, with no CSS behind them.
- Don't put a Tailwind `scale-*`, `rotate-*` or `translate-*` class on an
  element GSAP animates on the same axis. Tailwind v4 writes the separate CSS
  `scale` / `rotate` / `translate` properties, which stack with GSAP's
  `transform` instead of being replaced by it. Let GSAP set the start value.

## 4. Motion and accessibility

- Every GSAP effect is registered inside `gsap.matchMedia()` under
  `(prefers-reduced-motion: no-preference)` and reverted on unmount.
  With reduced motion the page is static: nothing pins and the carousels don't
  autoplay (they still respond to arrows, keys and drag).
- Pinned sequences (`ChapterScroll`, `PhaseJourney`) only apply at
  `min-width: 1024px`. Their layout uses `motion-safe:lg:` classes so the
  stacked / swipe fallback is the default markup.
- After web fonts load, the page calls `ScrollTrigger.sort()` + `refresh()`
  so trigger points match the final heading heights.

## 5. Notes / Gotchas

- **Never tween `filter` or `clip-path` from their computed `none`.** GSAP
  interpolates the numbers from 0, so `filter` turns black (`brightness(0)`).
  Always use `fromTo` with an explicit numeric start.
- **Give an entrance animation and a scrubbed timeline different elements.**
  If both animate the same property (e.g. chapter I's copy opacity), the scrub
  can record the mid-entrance value as its start. Chapter I's text then stays
  hidden, for example after reloading partway down the page. `ChapterScroll`
  animates the entrance on an outer `about-chapter-enter` wrapper and gives the
  scrub explicit `fromTo` values with `immediateRender: false`.
- `background-clip: text` doesn't paint through transformed children. The
  hero title is therefore solid gold while SplitText animates it, and the split
  is reverted afterwards so the gilded sheen takes over.
- The phase names and the team roster are placeholders until final content
  arrives.
