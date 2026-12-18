import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceDefenseEnemy, blocksDefenseTower, DEFENSE_ROAD, pointOnDefenseRoad } from './defenseRoad.js';

test('the shared road is continuous from the left entrance to the right gate', () => {
  assert.deepEqual(pointOnDefenseRoad(0), { x: 0, y: 205 });
  assert.deepEqual(pointOnDefenseRoad(1), { x: 800, y: 222 });
  for (let index = 1; index < DEFENSE_ROAD.length; index++) {
    const a = DEFENSE_ROAD[index - 1];
    const b = DEFENSE_ROAD[index];
    assert.ok(b.distance > a.distance);
    assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 12);
  }
});

test('every enemy variant stays on the road through bends and when slowed', () => {
  for (const [variant, speed] of [['grunt', .08], ['runner', .13], ['armored', .083], ['boss', .06]]) {
    const enemy = { t: 0, variant, speed };
    let steps = 0;
    while (enemy.t < 1 && steps < 3000) {
      const previous = enemy.t;
      const slowed = steps++ % 20 < 10;
      advanceDefenseEnemy(enemy, .025, slowed);
      assert.ok(Math.abs(enemy.t - Math.min(1, previous + .025 * speed * (slowed ? .5 : 1))) < 1e-10);
      assert.deepEqual({ x: enemy.x, y: enemy.y }, pointOnDefenseRoad(enemy.t));
      assert.equal(blocksDefenseTower(enemy.x, enemy.y), true);
    }
    assert.equal(enemy.t, 1);
    assert.equal(enemy.x, 800);
  }
});

test('placement keeps a tower footprint clear of the visible road', () => {
  assert.equal(blocksDefenseTower(0, 205 + 32), true);
  assert.equal(blocksDefenseTower(0, 205 - 43), false);
  assert.equal(blocksDefenseTower(400, 80), false);
});
