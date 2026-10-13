/**
 * Retries a load-mutate-save operation on a Mongoose VersionError (two requests
 * racing to save the same document — e.g. a minigame's last retry-reset and its
 * loss completion firing within the same tick). Each attempt calls `load()` for
 * a fresh copy and `mutate(doc)` to apply the change and save it, so a retry
 * re-reads the document the other request just wrote instead of clobbering it.
 */
export default async function withVersionRetry(load, mutate, attempts = 3) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const doc = await load();
    try {
      return await mutate(doc);
    } catch (error) {
      if (error.name !== "VersionError" || attempt === attempts) throw error;
    }
  }
}
