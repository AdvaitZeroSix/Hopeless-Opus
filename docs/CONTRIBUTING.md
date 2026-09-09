# Contributing — Branches, PRs, and Reviews

Read this once. It's short. Follow it every time.

## The one hard rule

**Never push to `staging`.** Not a hotfix, not a "tiny" change, not a README typo.
`staging` only ever changes through a reviewed and merged pull request.

`staging` is always deployable. If it's broken, the whole team is blocked.

---

## Workflow at a glance

```
1. Pick an issue / feature
2. Branch off the latest staging
3. Commit your work on that branch
4. Push the branch, open a PR
5. Request a code review
6. Address feedback
7. Reviewer approves -> squash merge
```

One branch = one issue or one feature. Don't stack unrelated changes in the same
branch.

---

## 1. Start from the latest staging

```bash
git checkout staging
git pull
git checkout -b <branch-name>
```

Always branch from an up-to-date `staging` so your PR diff is clean. Branch from
`staging`, not `main` — `main` lags behind and you'll get a messy diff and merge
conflicts.

## 2. Branch naming

Format:

```
<type>/<issue-number>-<short-description>
```

- **type** — what kind of change (see table)
- **issue-number** — the GitHub issue this addresses (skip if there genuinely
  isn't one, but prefer creating an issue first)
- **short-description** — 2–5 words, lowercase, hyphen-separated

| type       | use for                                             | example                          |
|------------|-----------------------------------------------------|----------------------------------|
| `feat`     | a new feature                                       | `feat/42-story-choice-engine`    |
| `fix`      | a bug fix                                           | `fix/57-timer-desync`            |
| `refactor` | restructuring code, no behaviour change             | `refactor/61-extract-auth-service` |
| `chore`    | tooling, deps, config, CI                           | `chore/12-add-eslint`            |
| `docs`     | documentation only                                  | `docs/19-api-contract`           |
| `test`     | adding or fixing tests only                         | `test/33-session-lifecycle`      |

Good:

```
feat/42-story-choice-engine
fix/57-minigame-timer-desync
chore/8-docker-compose-setup
```

Bad:

```
my-branch              # says nothing
viraj-work             # not a feature
fix                     # not specific, will collide
feature/new-stuff       # vague
Feat/42_Story_Engine    # wrong case, underscores
```

## 3. Commits

- Commit in small, working chunks — not one giant commit at the end.
- Present tense, imperative: `add story node renderer`, not `added` / `adds`.
- First line ≤ 72 chars. Add a body if the *why* isn't obvious.
- Don't commit `.env`, `node_modules/`, build output, or `.DS_Store`.

Example:

```
add server-authoritative minigame scoring

Score is now computed from the session timer + verified solution
payload instead of trusting the client's onComplete(true).
Closes #48.
```

## 4. Push and open the PR

```bash
git push -u origin <branch-name>
```

Then open a PR on GitHub **targeting `staging`**.

### PR checklist (before you request review)

- [ ] Title follows `type: short summary` (e.g. `feat: story choice engine`)
- [ ] Description says **what** changed and **why**
- [ ] Linked to its issue — `Closes #42` in the description
- [ ] Screenshots or a screen recording for any UI change
- [ ] Steps for the reviewer to test it locally
- [ ] `npm run lint`, `npm run build`, and `npm test` pass locally
- [ ] CI is green on the PR
- [ ] No unrelated changes, no leftover `console.log`, no commented-out code
- [ ] New dependency? One line in the description justifying it

### PR size

Keep PRs small — aim for under ~400 changed lines. A big feature = several small
PRs (e.g. model + endpoint, then UI, then polish). Small PRs get reviewed fast
and merged same day. Huge PRs sit for days and hide bugs.

## 5. Request a code review

- Assign **at least one reviewer** — a frontend PR goes to a frontend teammate,
  backend to a backend teammate. Use `CODEOWNERS` as the default.
- Every PR needs **1 approval minimum** before merge. Touching auth, scoring, or
  the deploy config: get **2**.
- Post the PR link in the team channel so it doesn't get missed.
- **You do not review and merge your own PR.**

### As the author, responding to review

- Reply to every comment — either "done" (with the fix pushed) or explain why not.
- Push fixes as new commits on the same branch; don't force-push during review
  (it makes re-reviewing hard). Squash happens at merge.
- Re-request review after you've addressed everything.

### As the reviewer

- Aim to review within **one working day**.
- Check: does it work, is it readable, does it match our patterns, are there
  tests where they matter, any security/scoring/data-loss risk.
- Be specific and kind. Suggest, don't demand. Approve once your comments are
  addressed — don't block on nitpicks, leave those as "non-blocking".

## 6. Merge

- **Squash merge** only (keeps `staging` history one-commit-per-PR and clean).
- Merge is done by the author **after** approval + green CI.

## 7. Keeping your branch fresh

Update your branch from `staging`, never from `main`. All PRs target `staging`, so
`staging` is the source of truth; merging `main` into your branch pulls in stale
or divergent history.

If `staging` moved ahead while your PR was open and GitHub shows conflicts:

```bash
git checkout staging
git pull
git checkout <your-branch>
git merge staging          # resolve conflicts, commit
git push
```

(Use `merge`, not `rebase`, on a branch that's already pushed and under review.)

---

## If you pushed to staging by accident

Tell the team immediately. Don't try to quietly fix it.

```bash
# you have NOT been pulled by others yet, and it's safe:
git checkout staging
git reset --hard origin/staging   # if the bad commit is only local
```

If it's already on the remote `staging`, coordinate with a lead — usually a
`git revert <sha>` PR, never a force-push to `staging`.

---

## TL;DR

1. Branch off latest `staging` (not `main`): `type/issue-short-desc`
2. Commit small, push the branch
3. Open a PR into `staging`, link the issue, fill the checklist
4. Request a review — need 1 approval (2 for auth/scoring/deploy)
5. Address feedback, get green CI
6. Squash merge
7. **Never push to `staging`.**
