# Claude Code — entry point

> **Not Claude?** You are in the wrong file. Read [`AGENTS.md`](./AGENTS.md) instead.

The guide for this package — navigation, non-negotiables, conventions,
doc–code sync, working style — lives in [`AGENTS.md`](./AGENTS.md).
Read it now, in full, before touching anything here. It applies to you as well;
nothing in it is overridden below.

Claude-only notes:

- **Docs are not optional.** All client documentation lives in [`docs/`](./docs/)
  ([`docs/README.md`](./docs/README.md) is the index). A new minigame or feature
  is not done until it has a doc; a behaviour change is not done until the
  matching doc (and its change log) is updated in the **same** task. See
  `AGENTS.md` → **Documenting a New Game or Feature** and **Doc–Code Sync Rule**.
- **Minigames are named `M<number>`** — component, file, and registry ID
  (`M1.jsx`, `M2.jsx`, …; a lowercase suffix like `M4c` only for variants of one
  slot). Its doc is `docs/minigames/M<number>-<slug>.md` and references the
  source file.
- Author docs and change-log lines with the committer's GitHub username, not a
  generic team name.
