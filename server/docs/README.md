# Server Documentation

Starting point for understanding the `server/` package — the Express REST API for
Hopeless Opus 2026.

Code is the source of truth. These docs explain the **current** implementation;
anything planned-but-not-built is marked as such (and mostly lives in the
top-level [`../../docs/`](../../docs/) planning folder, not here).

> Conventions, non-negotiables, and working rules → [`../AGENTS.md`](../AGENTS.md).
> New doc? Copy [`../../docs/DOC-TEMPLATE.md`](../../docs/DOC-TEMPLATE.md) and keep
> the same front matter / section structure as the rest of the project.

---

## Layout

| Folder | Contents |
|---|---|
| [`models/`](./models/) | One doc per Mongoose model — fields, types, defaults, constraints, indexes, and how each ties into the anti-cheat rules |
| [`sim/`](./sim/) | One doc per stress-test / simulation script in `server/sim/` — what it does, how to run it, what the results mean |

More folders get added as the server grows (`api/` for the endpoint contract —
though the canonical API doc is [`../../docs/api.md`](../../docs/api.md) once it
exists — `architecture/` for cross-cutting design, `developer/` for module
guides). Follow the same pattern: a folder per concern, a `README.md` index in
each, one focused doc per unit.

## Related planning docs (top-level `docs/`)

- [`../../docs/SETUP-AND-PLAN.md`](../../docs/SETUP-AND-PLAN.md) — target server
  skeleton (§1.5), anti-cheat baseline (§1.7), phase plan
- [`../../docs/DEV-PLAN-2026.md`](../../docs/DEV-PLAN-2026.md) — day-wise work plan
- [`../../docs/CONTRIBUTING.md`](../../docs/CONTRIBUTING.md) — branch / PR rules

## Rule: code change ⇒ doc change

A model, route, controller, or service change is not finished until the doc that
describes it is updated in the **same PR**. See
[`../AGENTS.md`](../AGENTS.md) → **Doc–Code Sync Rule**.
