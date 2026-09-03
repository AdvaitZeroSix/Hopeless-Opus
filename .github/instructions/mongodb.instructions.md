---
applyTo: "server/**"
---

# MongoDB guidance (mirrors the Claude Code skills in `.claude/skills/`)

GitHub Copilot has no "skill" mechanism, so this file points at the same
MongoDB reference material the other agents use. When a task matches one of the
areas below, open the referenced `SKILL.md` (and its `references/` folder) and
follow it.

- **Connection config / pooling / timeouts** — instantiating or configuring a
  MongoDB client (`mongoose.connect`, `MongoClient`), pool sizing, `ECONNREFUSED`
  / timeout / pool-exhaustion errors, serverless connection reuse.
  → `.claude/skills/mongodb-connection/SKILL.md`

- **Query performance / indexing** — "why is this query slow", "how do I index
  this", `explain()` output, `$lookup` cost, slow-query logs. Prefer indexing as
  the fix.
  → `.claude/skills/mongodb-query-optimizer/SKILL.md`

- **Schema / data modeling** — embed vs reference, one-to-many, unbounded arrays,
  16MB limit, schema validation, TTL, time series, migrations, polymorphic docs,
  index explosion. Bad schema is the root cause of most Mongo perf/cost issues.
  → `.claude/skills/mongodb-schema-design/SKILL.md`

- **Atlas Search / Vector Search / hybrid search** — full-text, autocomplete,
  fuzzy/substring matching, semantic similarity, embeddings, RAG.
  → `.claude/skills/mongodb-search-and-ai/SKILL.md`

Project note: this repo uses Mongoose 9 on Express 5. The `useNewUrlParser` /
`useUnifiedTopology` options from last year's code are no-ops now — drop them.
