import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceStoryView } from '../src/story/advanceStoryView.js';

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

for (const minigameId of ['MG1A', 'MG1Bd', '2_MG9A', '3_MG18']) {
  test(`${minigameId} session starts only after the saved checkpoint matches`, async () => {
    const save = deferred();
    const events = [];
    let checkpoint = 'before-game';
    const transition = advanceStoryView({
      predicted: { minigameId },
      previous: { storyID: checkpoint },
      advance: async () => {
        events.push('saving');
        await save.promise;
        checkpoint = minigameId;
        events.push('saved');
        return { minigameId };
      },
      show: async (node) => {
        // Mirrors the session endpoint's authoritative checkpoint requirement.
        assert.equal(node.storyID, checkpoint);
        events.push('session-start');
      },
    });
    assert.deepEqual(events, ['saving']);
    save.resolve();
    await transition;
    assert.deepEqual(events, ['saving', 'saved', 'session-start']);
  });
}

test('rejected minigame entry never mounts the predicted game', async () => {
  const shown = [];
  const error = new Error('Phase unavailable');
  await assert.rejects(advanceStoryView({
    predicted: { minigameId: 'MG1A' },
    previous: { storyID: 'before-game' },
    advance: async () => { throw error; },
    show: async (node) => { shown.push(node); },
  }), error);
  assert.deepEqual(shown, []);
});

test('ordinary scenes preview immediately and roll back on a failed save', async () => {
  const save = deferred();
  const shown = [];
  const transition = advanceStoryView({
    predicted: { story: { storyID: 'next-scene' } },
    previous: { storyID: 'previous-scene' },
    advance: () => save.promise,
    show: async (node) => { shown.push(node.storyID); },
  });
  assert.deepEqual(shown, ['next-scene']);
  save.reject(new Error('Save failed'));
  await assert.rejects(transition, /Save failed/);
  assert.deepEqual(shown, ['next-scene', 'previous-scene']);
});

test('server disagreement replaces a prediction with the saved node', async () => {
  const shown = [];
  await advanceStoryView({
    predicted: { story: { storyID: 'predicted-scene' } },
    advance: async () => ({ minigameId: 'MG2' }),
    show: async (node) => { shown.push(node.storyID); },
  });
  assert.deepEqual(shown, ['predicted-scene', 'MG2']);
});

test('uncached transitions use the server response, including story endings', async () => {
  const shown = [];
  await advanceStoryView({
    predicted: null,
    advance: async () => ({ story: null }),
    show: async (node) => { shown.push(node); },
  });
  assert.deepEqual(shown, [null]);
});
