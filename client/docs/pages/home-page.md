# Home Page — Landing Screen

> **Author**: Prasang-Motwani
> **Date modified**: 2026-09-14
> **Status**: Implemented
> **Classification**: client page reference
> **Summary**: Documents the default landing screen for the Hopeless Opus SPA, including the cinematic hero layout, the sound toggle, and the extracted primary navbar.
>
> **References — files this doc documents or depends on:**
> - Route fallback: [`../../src/App.jsx`](../../src/App.jsx)
> - Page: [`../../src/pages/Home.jsx`](../../src/pages/Home.jsx)
> - Navbar: [`../../src/components/Navbar.jsx`](../../src/components/Navbar.jsx)
> - Visual background: [`../../src/assets/home-page-bg.mp4`](../../src/assets/home-page-bg.mp4)
> - Related style entry: [`../../src/index.css`](../../src/index.css)
>
> **Change log:**
> - 2026-09-14 sparrow7559 — created the home page documentation.

---

## 1. Overview

The home page is the default route for the client app and acts as the landing screen for the Hopeless Opus experience. When no specific path is matched in `App.jsx`, the app renders `Home`, which sets up the fullscreen cinematic presentation and places the main narrative message at the center of the page.

The page is intentionally designed as a single, immersive hero screen with:

- a full-bleed background video
- dark atmospheric overlays for readability
- a fixed decorative border frame
- a reusable top navigation bar
- a large marketing headline and descriptive copy
- a sound toggle for the autoplayed background video

## 2. Working principle

### 2.1 Route entry

The app-level route logic in [`../../src/App.jsx`](../../src/App.jsx) falls back to `Home` when the current pathname does not match any minigame or section route. This keeps the page accessible at the root `/` and makes it the first impression of the application.

### 2.2 Structure of the page

`Home` in [`../../src/pages/Home.jsx`](../../src/pages/Home.jsx) returns a main layout made of layered elements:

1. `main` container with the full-screen layout and dark, warm-toned theme.
2. background video element using `home-page-bg.mp4` as the visual bed.
3. a gradient overlay to add contrast and atmospheric depth.
4. a thin framed border around the viewport edge.
5. the `Navbar` component above the hero copy.
6. a large text block with the title and summary paragraph.
7. a floating sound button in the lower-right corner.

### 2.3 Sound toggle

The sound button uses a `muted` state and `toggleSound()` to flip the `video` element between muted and unmuted playback. The logic is deliberately minimal:

- if the video element is not ready, it returns early
- it swaps the `muted` property and sets `video.volume = 1`
- if the video is unmuted, it attempts to resume playback
- it updates UI state so the button text changes from "Sound off" to "Sound on"

This is a lightweight pattern for autoplay media permission handling on the landing screen.

### 2.4 Navbar behavior

The navigation is extracted into [`../../src/components/Navbar.jsx`](../../src/components/Navbar.jsx) and keeps the same style and structure that was previously inline in the home page. It includes:

- a stylized `H` / `O` brand mark on the left
- section links for Home, About, Rules, Contact Us, and Leaderboard
- a right-aligned Login button
- warm gold-on-amber styling with subtle shadows and hover transitions

The links are standard anchor tags and are intended to route to SPA paths such as `/`, `/about`, `/rules`, `/contact`, `/leaderboard`, and `/login`.

### 2.5 Visual style

The home page uses Tailwind utility classes throughout instead of custom CSS for the layout and visual treatment. The design keeps the following characteristics:

- warm parchment-like text colors
- dark brown/black cinematic background
- gold accent highlights and border framing
- serif typography for the hero title and intro copy
- responsive scaling down to smaller screens without breaking the layout

## 3. Notes / Gotchas

- The `Home` screen is the default route and is intentionally the app entry.
- The background video is treated as decorative; the page still reads correctly with overlays and text contrast.
- The `Navbar` is reusable and should stay visually consistent across the app if it is used elsewhere.
- The layout depends on the surrounding app shell and viewport sizing; it is designed to fill the initial screen without introducing overflow or side gutters.
