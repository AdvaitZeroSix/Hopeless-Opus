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

## License

This project is for educational and development purposes.
