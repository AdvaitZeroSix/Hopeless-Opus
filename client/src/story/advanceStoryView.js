/** Preview scenes immediately; mount minigames only after progress is saved. */
export async function advanceStoryView({ predicted, previous, advance, show }) {
  const preview = predicted?.story;
  if (preview) await show(preview);

  try {
    const result = await advance();
    const actual = result.minigameId ? { storyID: result.minigameId } : result.story;
    if (!preview || actual?.storyID !== preview.storyID) await show(actual);
    return result;
  } catch (error) {
    if (preview) await show(previous);
    throw error;
  }
}
