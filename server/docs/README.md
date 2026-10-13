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
| [`phase-access.md`](./phase-access.md) | Team qualification, manual phase release and game boundaries |
| [`admin.md`](./admin.md) | Admin operations, provisioning and tests |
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

## Admin password email configuration

Set these in `server/.env`; see [admin.md](./admin.md) for reset behavior and failure handling.

| Variable | Value |
|---|---|
| `RESEND_API_KEY` | Resend API key; required for player forgot-password emails |
| `EMAIL_FROM` | Verified Resend sender address for password-reset emails; defaults to `joblessopus@istemanipal.com` |
| `CORS_ORIGINS` | First allowed origin supplies the emailed login URL; defaults to `http://localhost:5173` |

If either password email setting is absent, reset returns an explicit error without replacing the password.

- [Shared public/admin leaderboard](./leaderboard.md)
