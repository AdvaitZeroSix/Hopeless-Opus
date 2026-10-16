# M19 — The Keeper's Study

> **Author**: sashamakam
> **Date modified**: 2026-10-17
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: An eight-minute room puzzle linking a radio frequency, a symbol clock, a chest, and a four-letter door lock.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M19.jsx`](../../src/minigames/M19.jsx)
> - Asset manifest: [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`/m19`)
> - Supplied media: [Google Drive folder](https://drive.google.com/drive/folders/1Q6XhY7ewDsMQS0S0Zuq4Lwvf4Ptkr1wP)
>
> **Change log:**
> - 2026-10-17 AdvaitZeroSix — win card heading was the placeholder "TIME"; it now reads "The Door Opens".
> - 2026-10-16 AdvaitZeroSix — timer extended by 3 minutes, 5:00 → 8:00 (480 s) in the client fallback, the server rules and, through them, the score: the time penalty now runs from 1:00 to 8:00 (it was 1:00 to 5:00). Corrected the doc, which still said 10:00.
> - 2026-10-10 sashamakam — centered the emblems on the brass chest discs and replaced their arrow buttons with direct click/tap cycling.
> - 2026-10-09 sashamakam — pause the background music while inspecting the radio and resume it from the same playback position when returning to the room.
> - 2026-10-08 sashamakam — reduced the start instructions to “Inspect the room.”, removed the object guidance beneath the room, and made the artwork fill the viewport with floating timer badges.
> - 2026-10-08 sashamakam — inset the chest emblems to show their complete silhouettes without stretching, and expanded the clock video to an unpadded fullscreen view with its return button overlaid at the top left.
> - 2026-10-08 sashamakam — restyled the door lock with dark wood grain and aged brass, made its four letter boxes editable with typing and paste support, and removed per-letter correctness hints.
> - 2026-10-08 sashamakam — fitted the twelve supplied symbol images into the chest's four circles, added independent themed arrows and keyboard controls, and replaced the clock video with the newest supplied clip.

---

## 1. Overview

The player investigates objects already drawn into the room artwork. The radio reveals frequency **7139**. Reading those positions on the clock gives the chest combination **Tree, Moon, Wave, Star**. The opened chest supplies the final word puzzle for the door.

## 2. Controls and working principle

The start panel contains only **“Inspect the room.”** and the **Start Game** button. No object list or puzzle guidance appears beneath the room. Click or tap Start Game to begin. The room artwork fills the viewport without a frame or surrounding padding; the title and timer float over it. Artwork proportions and percentage-based hit areas stay aligned. Narrow viewports can pan horizontally to reach the complete room, and keyboard focus scrolls each object into view. Click or tap the radio, clock, box, or door panel to inspect it. **Back to Room** closes an object view.

The game's background music loops after Start Game and has a mute control. Opening the radio pauses this track so only the radio audio plays. Back to Room removes the radio audio and resumes the background track from its previous playback position, preserving the player's mute setting.

Click or tap a chest symbol directly to advance that circle through all twelve symbols in clock-position order: Moon, Trident, Wave, Peacock Feather, Elephant, Endless Knot, Tree, Bow & Arrow, Star, Flame, Sun, Lotus. There are no arrow buttons on the chest. Tab to a circle and use **Enter / Space** to advance it, or **ArrowUp / ArrowDown** to cycle forward or backward from the keyboard. Every circle retains its selected symbol when the player returns to the room.

The symbol images are local PNG assets. SVG viewboxes exclude the outer transparent margins, preserve each emblem's original proportions, and center it at 86% of the engraved circle's size so its complete silhouette stays visible. Each button is centered on the corresponding brass disc and sized to its inner face. Its position is a percentage of the same container as the chest image, so the emblems and click targets stay aligned on different screen sizes. The asset preloader includes all twelve symbol images.

The clock plays the newest **WhatsApp Video 2026-10-08 at 01.07.12.mp4** upload, stored locally as `m19_clock.mp4`. It autoplays muted and loops in an unpadded fullscreen view against black, preserving the complete frame and its aspect ratio. The Back to Room button stays anchored over the video's top-left corner, including on screens that letterbox the complete frame. Closing the clock removes the video element.

The correct combination opens the chest automatically. The open artwork persists for the current attempt and appears directly on subsequent visits. Its lid shows **II, IV, I, III** and its words are **Star, Semi, Moon, Drew**. Take the second, fourth, first, and third letters respectively to obtain **TIME**.

The door panel uses dark wood grain, aged brass borders, and matching brown arrow controls. Its four letter boxes support mouse/touch editing and wrap through A–Z using each box's up/down arrows or the keyboard's ArrowUp / ArrowDown. Typing advances to the next box and converts lowercase letters to uppercase. A pasted word fills consecutive boxes from the selected position; nonletters are ignored. ArrowLeft / ArrowRight move between boxes, and Backspace in an empty box moves back. Close or Escape returns to the room while retaining the entered letters. All boxes use the same neutral brass styling regardless of whether an individual letter is correct. Only the complete word TIME produces a success result; setting it wins automatically.

The timer starts at **8:00** (480 s, from `MG19` in `server/config/minigameRules.js`; `GAME_SECONDS` in `M19.jsx` is only the fallback) after Start Game, continues while inspecting objects, and stops on a win or at zero. Zero shows the failure overlay and blocks game input. State is component-local; reloading starts a fresh attempt. The optional `globalTimer` is displayed separately. The existing outcome hook reports the local terminal result to the embedding story, and `onSolved` runs after a win. This prototype does not compute a score or rewards.

## 3. Notes / Gotchas

The source PNGs and replacement video are checked into the game's asset directory rather than referencing expiring Drive download URLs. The latest clip is 848 × 478 and ten seconds long. Browser verification covers all four independent selectors, symbol wrapping, the chest opening and revisits, looping clock playback, and the editable door controls. Backend scoring and story completion remain outside the scope of these media and control changes.
