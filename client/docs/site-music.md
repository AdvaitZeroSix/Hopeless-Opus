# Site Music — Feature Reference

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-11
> **Status**: Implemented
> **Classification**: client feature reference
> **Summary**: Background music for every page with the Navbar (home, about, rules, contact, leaderboard, profile, 404). It is off by default; once a visitor turns it on, it continues from where the previous page left off and the choice is remembered.
>
> **References — files this doc documents or depends on:**
> - Component: [`../src/components/SiteMusic.jsx`](../src/components/SiteMusic.jsx)
> - Mounted by: [`../src/components/Navbar.jsx`](../src/components/Navbar.jsx)
> - Track: [`../src/assets/bahubali_epic.mp3`](../src/assets/bahubali_epic.mp3)
> - Related docs: [pages/home-page.md](./pages/home-page.md)
>
> **Change log:**
> - 2026-10-12 AdvaitZeroSix — music is off by default; toggle restyled as a plain translucent box.
> - 2026-10-11 AdvaitZeroSix — created; replaces the home page's own sound toggle.

---

## 1. Overview

The app has no client-side router. Every link is a full page load, which
stops any playing audio. `SiteMusic` makes the music feel continuous anyway:

1. **Mounted by the Navbar.** Every page that renders `<Navbar />` gets the
   `<audio>` element and the sound toggle (fixed, bottom-right). `/play` has no
   Navbar, so the story's own audio is never doubled up.
2. **Resumes position.** The current time is saved to `sessionStorage`
   (`ho-music-time`) on `timeupdate` and `pagehide`, and restored on the next
   page's `loadedmetadata`. Saving only starts *after* the restore; otherwise
   the new page's first `timeupdate` (at 0 s) would overwrite it.
3. **Off by default, remembers the choice.** On/off is stored in
   `localStorage` (`ho-music`). With nothing stored the music stays off; it
   only plays once the visitor presses the toggle, and stays on (or off) on
   every page until they change it.
4. **Autoplay policy.** Browsers block audio with sound until the user
   interacts with the page. For a visitor who has turned music on, if `play()`
   is refused on a new page, the first `pointerdown` or `keydown` anywhere
   starts it (clicks on the toggle itself are excluded). In
   practice Chrome lets music keep playing after a same-site link click.
5. **Honest toggle.** The button reads "Sound on" only while audio is actually
   playing, with animated equalizer bars (static under reduced motion). It is
   a plain translucent box with a thin gold border, matching the homepage.

## 2. Notes / Gotchas

- Storage access is wrapped in `try/catch`. In private mode or with storage
  blocked, the music still plays; it just won't resume or remember the choice.
- A truly seamless track (no restart gap between pages) would need
  client-side routing so the page never reloads. That's a larger change to
  `App.jsx` and every link.
