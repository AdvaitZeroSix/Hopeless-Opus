/** Preview scenes immediately; mount minigames only after progress is saved. */
export async function advanceStoryView({ predicted, previous, advance, show }) {
  const preview = predicted?.story;
  let previewShown = false;

  try {
    if (preview) {
      await show(preview);
      previewShown = true;
    }
    const result = await advance();
    const actual = result.minigameId ? { storyID: result.minigameId } : result.story;
    if (!preview || actual?.storyID !== preview.storyID) await show(actual);
    return result;
  } catch (error) {
    if (previewShown) await show(previous);
    throw error;
  }
}
