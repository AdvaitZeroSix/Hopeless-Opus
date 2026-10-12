# Home Page — Landing Screen

> **Author**: Prasang-Motwani
> **Date modified**: 2026-10-11
> **Status**: Implemented
> **Classification**: client page reference
> **Summary**: The default landing page: the background video is fixed behind the whole page; the hero (text straight on the video, decrypting description, translucent PLAY button), a countdown section, an FAQ carousel and a footer scroll up over it. Background music is site-wide; see [site-music.md](../site-music.md).
>
> **References — files this doc documents or depends on:**
> - Route fallback: [`../../src/App.jsx`](../../src/App.jsx)
> - Page (single file): [`../../src/pages/Home.jsx`](../../src/pages/Home.jsx)
> - Navbar: [`../../src/components/Navbar.jsx`](../../src/components/Navbar.jsx)
> - Background video: [`../../src/assets/homefinal.mp4`](../../src/assets/homefinal.mp4)
> - Site music: [`../../src/components/SiteMusic.jsx`](../../src/components/SiteMusic.jsx)
>
> **Change log:**
> - 2026-10-12 AdvaitZeroSix — countdown moved into its own larger section below the hero; start date set to 14 Oct 2026.
> - 2026-10-12 AdvaitZeroSix — added a countdown and a footer.
> - 2026-10-12 AdvaitZeroSix — stone styling replaced with plain translucent boxes; removed the scroll-progress bar.
> - 2026-10-12 AdvaitZeroSix — hero modelled on the original landing page: two-line title, longer description straight on the video with a decrypt effect, single stone PLAY button with sliding chevrons.
> - 2026-10-11 AdvaitZeroSix — old-stone styling instead of gradients; fixed video backdrop; removed How to play / Prizes / Leaderboard; FAQ became a carousel.
> - 2026-10-11 AdvaitZeroSix — homepage overhaul: animated hero, CTAs; scrollable sections (How to play, Prizes, Leaderboard teaser, FAQ); video shown full-frame; sound toggle moved to the site-wide `SiteMusic`.
> - 2026-09-14 sparrow7559 — created the home page documentation.

---

## 1. Overview

`Home` is what `App.jsx` renders when no other path matches.

| Part | What it does |
|---|---|
| Background video | `homefinal.mp4`, **fixed behind the whole page** at exactly the viewport size. It is never scaled, moved or tinted, so the full frame is always visible, and everything else scrolls up over it. Embers drift above it. |
| Hero copy | Kicker, solid-gold **HOPELESS / OPUS** title on two lines (letters rise in once Cinzel has loaded), ornament, and the description **straight on the video** with heavy text shadows. On desktop (≥1024px) each line **decrypts** from random letters, left to right; on smaller screens the lines rise into place. The copy drifts with the pointer on hover devices. |
| PLAY button | A single **translucent box** (dark see-through fill, thin gold border) with gold lettering → `/play` when a token exists (from `useAuth`), otherwise `/login`. Its three chevrons (from the original landing page) rest stacked as one; on hover or focus they slide out and pulse, and a gold outline ripples outward. |
| Frame corners, scroll cue | Brass corners 6px from the edges, clear of the navbar; "Scroll" with a dropping gold line. |
| Rune strip | A band of scrolling words between the hero and the sections below. |
| Countdown | Its own section directly below the hero: "The Opus Begins In" with four large translucent boxes (days · hours · minutes · seconds) counting down to `content.countdown.startsAt` (14 Oct 2026). The full date is shown in IST underneath. Each number rolls in when it changes; on phones the boxes form a 2×2 grid. Once the time passes it shows "The Opus Has Begun" with a PLAY button and stops ticking. |
| FAQ carousel | One **translucent card** per question; the active one is centred and the neighbours recede. Next/previous buttons, a `01 / 05` counter, arrow keys, drag/swipe, or click a side card. It sits on a translucent dark band so the text reads over the video. Ends with a "Contact us" link. |
| Footer | Logo, name, tagline and organiser credit; "Explore" links (Play, About, Rules, Leaderboard, Contact); "Questions?" → Contact; an optional "Follow" column (only when `footer.socials` has entries); © line and a "Back to top" button. Sits on a near-opaque dark band. |

The sound button in the corner comes from `SiteMusic`, which the Navbar
mounts on every page.

## 2. Editing content

All copy is in the `content` object at the top of `Home.jsx`: the kicker, the
title (an array, one entry per line), the description, the PLAY label, the rune
words, `countdown`, `footer` and `faq`. The "Can I play on my phone?" answer
reflects the existing `DeviceGate`, which only lets desktops and laptops play.

**Placeholders to replace before launch:**
- `countdown.startsAt`: the date is set (14 Oct 2026); confirm the start time (currently a 6:00 PM IST placeholder).
- `footer.organisedBy`: the exact credit line.
- `footer.socials`: add `{ label, href }` entries to show a "Follow" column.
- FAQ answers that start with "Placeholder".

## 3. Styling and motion

- Tailwind utility classes only: no stylesheet, `<style>` block or `style={{}}`.
- **Flat, not gradients.** Buttons and cards are plain translucent boxes: a
  see-through dark fill (`bg-[#0d0703]/55`), a thin gold border and a soft
  shadow. Buttons also blur a little of the video behind them. The shared
  class strings (`glassBox`, `glassButton`) are constants at the top of the file.
- Every animation is GSAP inside `gsap.matchMedia()` under
  `(prefers-reduced-motion: no-preference)`. With reduced motion the page is
  static and fully visible. Pointer effects (copy parallax, the PLAY hover)
  also require `(hover: hover)`.
- The hero copy stays hidden until Cinzel 700 has loaded (`whenTitleFontReady`,
  capped at 1.5 s). Splitting the title in the fallback font makes the letters
  jump when Cinzel arrives.

## 4. Notes / Gotchas

- The decrypt effect is a small custom tween (`decryptTween`), not GSAP's
  ScrambleText plugin: the plugin also scrambles spaces, which turns each line
  into one solid block of letters. While decrypting, lines are split with
  `whitespace-nowrap` so churning characters can't re-wrap the paragraph; the
  split is reverted afterwards.

- `Home.jsx` duplicates a few helpers from the About page (`EmberField`,
  `whenTitleFontReady`), because both pages are self-contained single files. If more pages adopt them, move them into a
  shared module.
- Don't put Tailwind `scale-*`, `rotate-*` or `translate-*` classes on elements
  GSAP animates on the same axis. Tailwind v4 writes the separate CSS
  properties, which stack with GSAP's `transform`.
