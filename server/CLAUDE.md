# Claude Code — entry point

> **Not Claude?** You are in the wrong file. Read [`AGENTS.md`](./AGENTS.md) instead.

The guide for this package — navigation, non-negotiables, conventions,
doc–code sync, working style — lives in [`AGENTS.md`](./AGENTS.md).
Read it now, in full, before touching anything here. It applies to you as well;
nothing in it is overridden below.

Claude-only notes:

- **Docs are not optional.** Server documentation lives in [`docs/`](./docs/)
  ([`docs/README.md`](./docs/README.md) is the hub; model docs are in
  [`docs/models/`](./docs/models/)). A new model, module, or feature is not done
  until it has a doc; a schema/behaviour change is not done until the matching
  doc (body + `Date modified` / change log) is updated in the **same** task. See
  `AGENTS.md` → **Doc–Code Sync Rule** and **Documenting a New Model or Feature**.
- Author docs and change-log lines with the committer's GitHub username, not a
  generic team name.
