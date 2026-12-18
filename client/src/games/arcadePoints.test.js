import test from 'node:test';
import assert from 'node:assert/strict';
import { grantStarterPoints, isPointGameLevel, levelPointDebit, POINT_GAME_LEVELS, usesLevelPoints } from '../../../shared/arcadePoints.mjs';
import { games } from '../data/games.js';
import { gameGuides } from './gameGuides.js';

test('starter points are applied once and preserve existing balances', () => {
  const existing = { credits: 25 };
  grantStarterPoints(existing);
  grantStarterPoints(existing);
  assert.equal(existing.credits, 65);
  const newcomer = {};
  grantStarterPoints(newcomer);
  assert.equal(newcomer.credits, 40);
});

test('Zombie Survival can debit endless waves without changing other game limits', () => {
  assert.equal(isPointGameLevel('zombie-survival', 6), true);
  assert.equal(isPointGameLevel('zombie-survival', 123), true);
  assert.equal(isPointGameLevel('zombie-survival', Infinity), false);
  assert.equal(isPointGameLevel('zombie-survival', 6.5), false);
  assert.equal(isPointGameLevel('racing-rivals', 4), false);
});

test('Tower Defense accepts wave clears past its former limit and still validates wave numbers', () => {
  for (const wave of [8, 9, 101, 10000]) assert.equal(isPointGameLevel('tower-defense', wave), true);
  for (const wave of [0, 9.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(isPointGameLevel('tower-defense', wave), false);
  }
  assert.equal(isPointGameLevel('racing-rivals', 4), false);
});

test('Treasure Hunt accepts temple clears past 20 and still validates level numbers', () => {
  for (const level of [20, 21, 123, 10000]) assert.equal(isPointGameLevel('treasure-hunt', level), true);
  for (const level of [0, 21.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(isPointGameLevel('treasure-hunt', level), false);
  }
  assert.equal(isPointGameLevel('racing-rivals', 4), false);
});

test('Puzzle Master accepts board clears past 30 and still validates level numbers', () => {
  for (const level of [30, 31, 123, 10000]) assert.equal(isPointGameLevel('puzzle-master', level), true);
  for (const level of [0, 31.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(isPointGameLevel('puzzle-master', level), false);
  }
  assert.equal(isPointGameLevel('racing-rivals', 4), false);
});

test('Kingdom Builder accepts contract clears beyond 20 and validates contract numbers', () => {
  for (const level of [20, 21, 123, 10000]) assert.equal(isPointGameLevel('kingdom-builder', level), true);
  for (const level of [0, 21.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(isPointGameLevel('kingdom-builder', level), false);
  }
});

test('the starter balance covers four clears shared by all six games', () => {
  assert.equal(Object.keys(POINT_GAME_LEVELS).length, games.length);
  for (const { slug } of games) assert.equal(POINT_GAME_LEVELS[slug], gameGuides[slug].levels);
  assert.equal(usesLevelPoints('kingdom-builder'), true);
  let balance = 40;
  for (const slug of ['kingdom-builder', 'treasure-hunt', 'racing-rivals', 'puzzle-master']) {
    assert.equal(usesLevelPoints(slug), true);
    const debit = levelPointDebit(balance, false);
    assert.equal(debit.charged, true);
    balance = debit.balance;
  }
  assert.equal(balance, 0);
  assert.equal(levelPointDebit(balance, false), null);
  assert.deepEqual(levelPointDebit(balance, true), { balance: 0, charged: false });
});
