import assert from 'node:assert/strict';
import test from 'node:test';
import { games } from '../data/games.js';
import { gameGuides, getLevelBreak } from './gameGuides.js';

test('all official games have a guide and progression', () => {
  assert.deepEqual(new Set(Object.keys(gameGuides)), new Set(games.map(game => game.slug)));
  for (const { steps, levels } of Object.values(gameGuides)) {
    assert.ok(steps.length >= 3);
    assert.ok(levels === null || levels >= 2);
  }
  assert.equal(gameGuides['zombie-survival'].levels, null);
});

test('level completion waits for a new playable level and does not override a final result', () => {
  assert.deepEqual(getLevelBreak(1, { level: 2 }), { completed: 1, next: 2 });
  assert.equal(getLevelBreak(2, { level: 2 }), null);
  assert.equal(getLevelBreak(2, { level: 1 }), null);
  assert.equal(getLevelBreak(2, { level: 3, over: true }), null);
});
