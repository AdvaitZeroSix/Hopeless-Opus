# Sliding Puzzle

A simple 3×3 sliding puzzle game built with React and Tailwind CSS.

## Features

* 3×3 sliding puzzle board
* Tiles numbered 1–8
* Empty tile space
* Click-to-move tiles
* Randomized but solvable puzzles
* Shuffle button
* Reset button
* Win detection
* Responsive user interface
* No timer or move counter

## Tech Stack

* **React**
* **JavaScript**
* **Tailwind CSS**
* **Vite**

## Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd <repository-name>
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Development Server

```bash
npm run dev
```

Open the local URL shown in the terminal, usually:

```text
http://localhost:5173
```

## How to Play

The goal is to arrange the tiles in the following order:

```text
1 2 3
4 5 6
7 8
```

### Rules

1. Click a tile that is directly next to the empty space.
2. The tile moves into the empty space.
3. Continue moving tiles until they are arranged correctly.
4. A success message appears when the puzzle is solved.

You can also use:

* **Shuffle** — creates a new solvable puzzle.
* **Reset** — returns the puzzle to its solved state.

## Development Workflow

All development must follow the team's contribution guidelines.

Start by creating a branch from the latest `staging` branch:

```bash
git checkout staging
git pull
git checkout -b feat/<issue-number>-sliding-puzzle
```

Make your changes, then commit them:

```bash
git add .
git commit -m "add sliding puzzle game"
```

Push your branch:

```bash
git push -u origin feat/<issue-number>-sliding-puzzle
```

Then open a Pull Request targeting the `staging` branch.

**Never push directly to `staging`.**

For the complete development and contribution workflow, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Testing

Before opening a Pull Request, run:

```bash
npm run lint
npm run build
npm test
```

Make sure all checks pass before requesting a review.

## Pull Requests

When creating a Pull Request:

* Target the `staging` branch.
* Use a title such as `feat: sliding puzzle game`.
* Explain what was changed and why.
* Link the relevant issue.
* Include screenshots or a screen recording for UI changes.
* Keep the PR focused on one feature or issue.
* Make sure CI checks are passing.
* Request at least one reviewer.
* Address all review comments before merging.

Pull Requests are merged using **squash merge** after approval.

## Project Structure

```text
sliding-puzzle/
├── src/
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── public/
├── package.json
├── vite.config.js
├── README.md
└── CONTRIBUTING.md
```

## Future Improvements

Possible future additions include:

* Replace numbered tiles with actual images.
* Add different puzzle images.
* Add difficulty levels.
* Add animations.
* Add sound effects.
* Add additional puzzle sizes.

## Ending — The Old Woman's Letter

Both end states (puzzle solved and timer expired) offer a **READ THE LETTER**
button next to the replay button. It opens a two-page flipbook over the whole
screen showing the 18 pages in `src/assets/Old Woman Letter/` (`1.png`–`18.png`,
loaded with `import.meta.glob` and sorted numerically).

* The book fills the whole viewport; the two facing pages are anchored to the
  centre so their inner edges meet at the binding.
* A hand-laced long-stitch binding sits in the gutter (`Binding`): twelve thin
  cords drawn in CSS, jittered by a sine so no two match. Its height follows the
  page the browser actually renders — the page images vary from 1.09 to 2.08 in
  aspect, so each `Page` reports its natural ratio and the lacing is sized to the
  shorter of the two facing pages rather than to the viewport.
* Two facing pages are visible at a time.
* `←` / `→` or the on-screen **PREVIOUS** / **NEXT** buttons turn the pages,
  with a 1100 ms CSS `rotateY` page-flip around the spine (`FLIP_MS` is the one
  knob for its duration), plus `m15-page-sway`, which lifts, bends and settles
  the sheet, and `m15-page-shade`, a shadow raking across it mid-turn.
* The control bar uses the game's Cinzel face and gold-on-brown palette.
* **NEXT** (or `→`) on the last spread ends the minigame: it calls
  `onComplete(won)`, so the story moves on to the node that result earns. There
  is no close button; `Escape` only returns to the end screen.
* M15 takes `onComplete` from `MinigameLoader`. Inside the story the end screen
  also offers **CONTINUE**, which reports the same result for a player who skips
  the letter. Opened standalone at `/m15` there is no story to return to, so that
  button stays **PLAY AGAIN** / **TRY AGAIN**.
* The puzzle's own arrow-key handler is inert once the game has ended, so there
  is no key conflict.

Implemented by the `LetterBook` component in
[`src/minigames/M15.jsx`](../../src/minigames/M15.jsx).

## Change Log

* **sparrow7559** — added the Old Woman's Letter flipbook to both the win and
  lose endings; full-screen book with a swaying page turn.

## License

This project is for educational and development purposes.
