import test from 'node:test';
import assert from 'node:assert/strict';
import { gameGuides } from './gameGuides.js';
import { SURVIVAL_WAVES, getSurvivalWave, survivalPursuit, survivalSpawnPoint, survivalWaveAttempt } from './survivalWaves.js';

test('every survival wave adds zombies, pressure, and its own arena and type', () => {
  assert.equal(gameGuides['zombie-survival'].levels, null);
  assert.deepEqual(SURVIVAL_WAVES.map(wave => wave.count), [18, 21, 24, 27, 30]);
  for (const field of ['arena', 'art', 'type']) {
    assert.equal(new Set(SURVIVAL_WAVES.map(wave => wave[field])).size, SURVIVAL_WAVES.length);
  }
  for (let i = 1; i < SURVIVAL_WAVES.length; i++) {
    const before = SURVIVAL_WAVES[i - 1], after = SURVIVAL_WAVES[i];
    assert.ok(after.speed > before.speed && after.interval < before.interval && after.hp >= before.hp);
  }
});

test('generated survival waves keep changing the arena and palette after wave five', () => {
  let previous = getSurvivalWave(5);
  for (let level = 6; level <= 120; level++) {
    const wave = getSurvivalWave(level);
    assert.equal(wave.variant, level);
    assert.notEqual(wave.arena, previous.arena);
    assert.notEqual(wave.hue, previous.hue);
    assert.ok(wave.count >= previous.count && wave.speed > previous.speed && wave.interval < previous.interval);
    assert.ok(wave.hp >= previous.hp);
    assert.deepEqual(getSurvivalWave(level), wave);
    previous = wave;
  }
});

test('survival spawns are repeatable and keep their distance throughout the arena', () => {
  const positions = [{ x: 15, y: 48 }, { x: 785, y: 428 }, { x: 400, y: 225 }];
  for (const [i, wave] of SURVIVAL_WAVES.entries()) {
    for (let index = 0; index < wave.count; index++) {
      for (const player of positions) {
        const point = survivalSpawnPoint(index, i + 1, player, 800, 450);
        assert.ok(Math.hypot(point.x - player.x, point.y - player.y) >= 170);
        assert.deepEqual(point, survivalSpawnPoint(index, i + 1, player, 800, 450));
      }
    }
  }
});

test('stalkers weave at a distance and brutes charge when in range', () => {
  assert.notEqual(survivalPursuit('Stalker', 120, 1).steering, 0);
  assert.equal(survivalPursuit('Stalker', 50, 1).steering, 0);
  assert.ok(survivalPursuit('Brute', 92, 1).speedBonus > 0);
  assert.equal(survivalPursuit('Brute', 160, 1).speedBonus, 0);
  assert.deepEqual(survivalPursuit('Drifter', 100, 1), { steering: 0, speedBonus: 0 });
});

test('retrying restores the start of the same wave, including generated waves', () => {
  for (const level of [1, 2, 3, 4, 5, 6, 42]) {
    const stage = getSurvivalWave(level);
    const checkpoint = { level, score: level * 230, hp: 2, player: { x: 400, y: 250 } };
    const failed = survivalWaveAttempt(checkpoint);
    failed.hp = 0;
    failed.score += 100;
    failed.player.x = 15;
    failed.waveRemaining--;
    const retry = survivalWaveAttempt(checkpoint);
    assert.equal(retry.level, level);
    assert.equal(retry.hp, 2);
    assert.equal(retry.score, level * 230);
    assert.deepEqual(retry.player, { x: 400, y: 250 });
    assert.equal(retry.waveRemaining, stage.count);
    assert.deepEqual(retry.stage, stage);
  }
});
