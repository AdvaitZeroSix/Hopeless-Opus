# TimeJumpScreen — Feature Reference

> **Author**: Neelesh Singh (itsneeleshsingh)
> **Date modified**: 2026-10-13
> **Status**: Implemented
> **Classification**: client feature reference
> **Summary**: Fullscreen temporal transition screen mounted during story era jumps in the `/play` visual novel, displaying an authentic 16th-century nautical parchment map with transition years inscribed inside a central cartouche box in vintage Didone typography, supporting smooth fade animations and custom video cutscenes.
>
> **References — files this doc documents or depends on:**
> - Component: [`../src/components/TimeJumpScreen.jsx`](../src/components/TimeJumpScreen.jsx)
> - Mounted by: [`../src/components/GameSlide.jsx`](../src/components/GameSlide.jsx)
> - Map artwork: [`../src/assets/timejump_bg.jpg`](../src/assets/timejump_bg.jpg)
> - Typography definitions: [`../src/index.css`](../src/index.css) (`Cinzel`, `Bodoni Moda`, `Playfair Display`)
> - Story graph nodes: [`../../server/story/storyphase2.json`](../../server/story/storyphase2.json)
> - Related docs: [pages/play-page.md](./pages/play-page.md)
>
> **Change log:**
> - 2026-10-13 Neelesh Singh (itsneeleshsingh) — initial documentation for `TimeJumpScreen.jsx`, documenting parchment map theming, cartouche coordinate layout, typography font-stack, fade-in/fade-out choreography, and story integration.

---

## 1. Overview

During the visual novel progression in `/play`, specific story moments involve temporal shifts between eras (e.g. from the 16th-century Mughal empire in 1564 to modern-day 2026, or the late 20th century in 1987). Rather than displaying these transitions as plain dialogue lines, `TimeJumpScreen` presents a dedicated, atmospheric full-screen transition.

`GameSlide.jsx` inspects the active story node. If the node contains explicit `timeJump` metadata, is registered in `NODE_YEAR_MAP` (e.g., `2_img_jumpin_1002c`, `2_img_jumpin_1003e`, `3_3`), or includes a text pattern matching `/from\s+([A-Za-z0-9\s]+?)\s+to\s+([A-Za-z0-9\s]+)/i`, `GameSlide` mounts `<TimeJumpScreen />` in place of standard character dialogue.

When the player clicks the screen or presses Space/Enter/ArrowRight, the screen performs a smooth fade-out and fires `onComplete()`, advancing the visual novel story to the destination node.

---

## 2. Visual Structure and Working Principle

### 2.1 Dual-Mode Presentation: Parchment Map vs. Video Cutscene

`TimeJumpScreen` supports two display modes based on `customMedia` (or the default export `TIME_JUMP_MEDIA`):

1. **Parchment Map Mode (Default):**
   - Renders a high-resolution antique 16th-century cartographic map (`timejump_bg.jpg`) locked inside a `16:9` aspect ratio container (`max-w-[1920px] max-h-[1080px]`).
   - A soft radial vignette (`radial-gradient(ellipse_at_center, transparent 40%, rgba(18,12,7,0.45) 75%, rgba(8,5,2,0.8) 100%)`) creates visual focus on the center while shading the outer borders into the black background.
   - Above the central cartouche, an era header tag displays `"TEMPORAL TRANSITION"` rendered in small-caps `Cinzel` with horizontal flanking rule lines.
2. **Video Cutscene Mode:**
   - If `customMedia` is provided and points to a video URL (`.mp4`, `.webm`, or Cloudinary `/video/upload/`), it mounts a `<video>` element with `autoPlay`, `playsInline`, and muted autoplay failure recovery.
   - Reaching the end of the video (`onEnded`) triggers `handleAdvance()`.

### 2.2 Cartouche Inscription & Typography

In the parchment map mode, the years are inscribed directly inside the illustrated rectangular central cartouche box:

- **Positioning:** The cartouche container is placed at `top: 49.8%`, `left: 50.0%`, sized to `width: 27%`, `height: 10.5%` with `-translate-x-1/2 -translate-y-1/2` to precisely fit the printed cartouche frame on the map artwork.
- **Font Stack:** Styled with `font-family: 'Bodoni Moda', 'Playfair Display', serif`, providing high-contrast vintage Didone numerals with classic serifs.
- **Shadow and Color:** The numerals use dark sepia ink (`#1c1208`) paired with a warm parchment drop shadow (`drop-shadow-[0_1px_1px_rgba(255,248,230,0.6)]`), giving the impression of handwritten calligraphy on aged paper.
- **Narrative Subtitle:** Below the cartouche (at `top: 66%`), italic narrative copy describes the leap (e.g., `"Jump in time from 1564 to 2026"`).
- **Advance Prompt:** A pulsing mono prompt (`"Click or Press Space to advance ▼"`) guides user interaction.

### 2.3 Fade Choreography

To prevent jarring visual cuts:
- **Mount Fade-In:** On mount, an initial `40ms` timer sets `fadedIn = true`, transitioning opacity from `0` to `1` and scale from `0.98` to `1.0` over `700ms ease-in-out`.
- **Advance Fade-Out:** When `handleAdvance()` is invoked:
  1. `isAdvancingRef.current` guards against double-invocation.
  2. `isFadingOut` is set to `true`, transitioning opacity to `0`, slightly scaling up (`scale-[1.02]`), and dimming brightness.
  3. After a `700ms` timeout matching the transition duration, `onComplete()` is called to advance the story slide.

### 2.4 Navigation Controls

The transition can be advanced via:
- Mouse / touch pointer click anywhere on the screen.
- Keyboard listeners for `Space`, `Enter`, or `ArrowRight`.

---

## 3. Notes / Gotchas

- **Header Hidden During Transitions:** In `GameSlide.jsx`, the top navigation bar (`<header>`) is marked `hidden={!!activeMinigame || !!timeJumpData}` to ensure an immersive fullscreen presentation.
- **Self-Hosted Local Fonts:** The Didone font stack (`Bodoni Moda`, `Playfair Display`) and `Cinzel` are hosted locally in `client/public/fonts/*.woff2` and declared via `@font-face` in `client/src/index.css`. This prevents external Google Font network latency or CORS failures from delaying the appearance of cartouche typography.
- **Storage and Progression:** `TimeJumpScreen` is purely presentational and does not manage story state directly; state advancement is handled through the parent `GameSlide` callback (`advance(story.storyID, { choiceIndex: 0 })`), which updates checkpoint progress on the server.
