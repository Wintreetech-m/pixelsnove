import test from 'node:test';
import assert from 'node:assert/strict';
import { arePuzzleNeighbors, createPuzzleBoard, easePuzzleSwap } from './puzzleLogic.js';
import { campaignEnvironment } from './campaignArt.js';
import { puzzleBackdropAssets, puzzleTheme } from './puzzleArt.js';
import {
  advanceRaceCheckpoints, canPlaceDefenseTower, canUpgradeDefenseTower, defenseTowerStats, defenseUpgradeCost,
  moveGridPlayer, puzzleLevelConfig, raceTrackLength, RACE_TRACK_PATH, RACE_TRACKS, stepRacingCar,
  treasureRelicsForLevel, resolveSurvivalContact,
  stepSurvivalWeapon, SURVIVAL_DAMAGE_GRACE_SECONDS, SURVIVAL_STARTING_LIVES,
  SURVIVAL_SHOT_INTERVAL, SURVIVAL_RAPID_SHOT_INTERVAL, survivalShotHits, createTreasureLevel, treasureReachableCells, moveTreasurePlayer,
  treasureFireState, resolveTreasureFireContact, treasureGateStatus, defenseWaveConfig,
  puzzleAttemptResult, puzzleRandomForLevel, racingAttemptResult,
} from './gameRules.js';

test('Puzzle Master exposes progressively harder level objectives', () => {
  for (let level = 2; level <= 30; level++) {
    const previous = puzzleLevelConfig(level - 1);
    const next = puzzleLevelConfig(level);
    assert.ok(next.goal > previous.goal);
    assert.ok(next.moves <= previous.moves);
    assert.ok(next.minimumMatches >= previous.minimumMatches);
    assert.ok(next.minimumPowerMatches >= previous.minimumPowerMatches);
  }
  assert.ok(puzzleLevelConfig(30).moves < puzzleLevelConfig(1).moves);
});

test('Puzzle Master needs all three objectives and a retry repeats its board and refill sequence', () => {
  const config = puzzleLevelConfig(1);
  assert.equal(config.minimumMatches, 9);
  assert.equal(puzzleAttemptResult(config, config.goal, 1, 1, 10), 'playing');
  assert.equal(puzzleAttemptResult(config, config.goal - 1, 9, 1, 0), 'failed');
  assert.equal(puzzleAttemptResult(config, config.goal, 9, 0, 0), 'failed');
  assert.equal(puzzleAttemptResult(config, config.goal, 9, 1, 0), 'cleared');
  const attempt = level => {
    const random = puzzleRandomForLevel(level);
    return { board: createPuzzleBoard(random), refill: Array.from({ length: 12 }, () => random(5)) };
  };
  assert.deepEqual(attempt(2), attempt(2));
  assert.notDeepEqual(attempt(1), attempt(2));
});

test('Puzzle Master switches the actual background across adjacent levels and room cycles', () => {
  const knownTextures = new Set(['map', ...puzzleBackdropAssets.map(([texture]) => texture)]);
  for (let level = 2; level <= 240; level++) {
    assert.ok(knownTextures.has(puzzleTheme(level).texture));
    assert.notEqual(puzzleTheme(level).texture, puzzleTheme(level - 1).texture);
  }
  assert.equal(puzzleTheme(6).texture, 'puzzle-coral');
  assert.equal(puzzleTheme(30).texture, 'puzzle-eclipse');
  assert.equal(puzzleTheme(31).texture, 'map');
  assert.notEqual(puzzleTheme(31).accent, puzzleTheme(1).accent);
});

test('Puzzle Master keeps late boards seeded and objectives within the move budget', () => {
  const opening = puzzleLevelConfig(30);
  const next = puzzleLevelConfig(31);
  assert.ok(next.goal > opening.goal);
  for (const level of [31, 60, 123, 10000, 2 ** 32 + 1, Number.MAX_SAFE_INTEGER]) {
    const config = puzzleLevelConfig(level);
    assert.ok(config.goal >= next.goal && config.goal <= 1736);
    assert.ok(config.minimumPowerMatches <= config.minimumMatches && config.minimumMatches <= config.moves);
    const board = createPuzzleBoard(puzzleRandomForLevel(level));
    assert.deepEqual(board, createPuzzleBoard(puzzleRandomForLevel(level)));
  }
  assert.notDeepEqual(createPuzzleBoard(puzzleRandomForLevel(2 ** 32 + 1)), createPuzzleBoard(puzzleRandomForLevel(1)));
});
test('Puzzle Master swap animation eases smoothly from its start to its destination', () => {
  assert.equal(easePuzzleSwap(-1), 0);
  assert.equal(easePuzzleSwap(0), 0);
  assert.equal(easePuzzleSwap(.5), .5);
  assert.equal(easePuzzleSwap(1), 1);
  assert.equal(easePuzzleSwap(2), 1);
});

test('Puzzle Master click-swaps accept only one adjacent tile in any direction', () => {
  assert.equal(arePuzzleNeighbors(9, 10), true);
  assert.equal(arePuzzleNeighbors(9, 17), true);
  assert.equal(arePuzzleNeighbors(9, 8), true);
  assert.equal(arePuzzleNeighbors(9, 1), true);
  assert.equal(arePuzzleNeighbors(9, 11), false);
  assert.equal(arePuzzleNeighbors(9, 25), false);
  assert.equal(arePuzzleNeighbors(7, 8), false);
});

test('Treasure Hunt creates a repeatable but different relic layout for each level', () => {
  const first = treasureRelicsForLevel(1);
  assert.deepEqual(treasureRelicsForLevel(1), first);
  assert.equal(new Set(first).size, 8);
  assert.ok(first.every((cell) => cell >= 0 && cell < 70));
  assert.notDeepEqual(treasureRelicsForLevel(2), first);
});

test('Treasure Hunt levels are deterministic, solvable and place every objective on reachable ground', () => {
  const first = createTreasureLevel(1), next = createTreasureLevel(2);
  assert.deepEqual(createTreasureLevel(1), first);
  assert.notDeepEqual(next, first);
  for (let number = 1; number <= 20; number++) {
    const level = createTreasureLevel(number);
    const reachable = new Set(treasureReachableCells(level.walls));
    assert.ok(reachable.has(level.exit));
    assert.ok(reachable.has(level.key));
    assert.equal(level.relics.length, 8 + Math.floor((number - 1) / 5));
    assert.ok(level.relics.every(cell => reachable.has(cell)));
    assert.ok(level.walls.every(cell => !reachable.has(cell)));
    assert.ok(level.fires.every(fire => reachable.has(fire.cell) && !level.relics.includes(fire.cell) && fire.cell !== level.key));
    assert.equal(level.cannons.length, number < 10 ? 10 : 12);
    assert.equal(level.cannons.filter(cannon => cannon.side === 'left').length, level.cannons.length / 2);
    assert.equal(level.cannons.filter(cannon => cannon.side === 'right').length, level.cannons.length / 2);
    assert.equal(new Set(level.cannons.map(cannon => `${cannon.side}:${cannon.row}`)).size, level.cannons.length);
    assert.ok(level.cannons.every(cannon => cannon.row >= 1 && cannon.row <= 6));
  }
  assert.equal(first.fires.length, 2);
  assert.equal(createTreasureLevel(9).fires.length, 4);
  assert.equal(createTreasureLevel(17).fires.length, 6);
  assert.ok(next.projectileSpeed > first.projectileSpeed);
  assert.ok(next.cannons[0].interval < first.cannons[0].interval);
});

test('Treasure Hunt movement blocks temple stones and moves one cardinal tile at a time', () => {
  const walls = new Set([1]);
  assert.deepEqual(moveTreasurePlayer({ x: 0, y: 0 }, 1, 0, walls), { x: 0, y: 0 });
  assert.deepEqual(moveTreasurePlayer({ x: 0, y: 0 }, 1, 1, walls), { x: 0, y: 0 });
  assert.deepEqual(moveTreasurePlayer({ x: 0, y: 0 }, 0, 1, walls), { x: 0, y: 1 });
});

test('Treasure Hunt generates distinct reachable temples with bounded hazard timing past 20', () => {
  const formerFinal = createTreasureLevel(20);
  let previous = formerFinal;
  for (const number of [21, 22, 45, 123, 10000, 2 ** 32 + 1, Number.MAX_SAFE_INTEGER]) {
    const temple = createTreasureLevel(number);
    const reachable = new Set(treasureReachableCells(temple.walls));
    assert.deepEqual(temple, createTreasureLevel(number));
    assert.notDeepEqual(temple.walls, previous.walls);
    assert.ok([temple.key, temple.exit, ...temple.relics].every(cell => reachable.has(cell)));
    assert.equal(new Set([...temple.relics, temple.key, temple.exit]).size, temple.relics.length + 2);
    assert.ok(temple.fires.every(({ cell }) => reachable.has(cell) && cell !== temple.key && !temple.relics.includes(cell)));
    assert.ok(temple.projectileSpeed > formerFinal.projectileSpeed && temple.projectileSpeed <= 312);
    assert.ok(temple.cannons.every(({ interval, phase }) => interval >= 4.9 && interval < formerFinal.cannons[0].interval && phase > 0));
    previous = temple;
  }
  assert.notDeepEqual(createTreasureLevel(2 ** 32 + 1).walls, createTreasureLevel(1).walls);
});

test('the temple gate requires every coin and the key from the current temple', () => {
  const { relics } = createTreasureLevel(1);
  const almostAll = new Set([...relics.slice(1), 0]);
  assert.deepEqual(treasureGateStatus(relics, almostAll, true), { coinsLeft: 1, needsKey: false, open: false });
  assert.deepEqual(treasureGateStatus(relics, new Set(relics), false), { coinsLeft: 0, needsKey: true, open: false });
  assert.deepEqual(treasureGateStatus(relics, new Set(relics), true), { coinsLeft: 0, needsKey: false, open: true });
  assert.equal(treasureGateStatus(createTreasureLevel(2).relics, new Set(), false).coinsLeft, 8);
});

test('Racing Rivals requires all laps and tightens qualification across tracks', () => {
  const [forest, canyon, alpine] = RACE_TRACKS;
  const rivals = [2.1, 2.0, 1.99];
  assert.equal(racingAttemptResult(forest, 1, rivals), null);
  assert.deepEqual(racingAttemptResult(forest, 2, rivals), { place: 3, qualified: true });
  assert.deepEqual(racingAttemptResult(canyon, 2, rivals), { place: 3, qualified: false });
  assert.equal(racingAttemptResult(alpine, 2, []), null);
  assert.deepEqual(racingAttemptResult(alpine, 3, [3, 2, 2]), { place: 2, qualified: false });
});

test('Tower Defense starts with a full wave and adds pressure to every later wave', () => {
  assert.equal(defenseWaveConfig(1).count, 18);
  for (let level = 2; level <= 8; level++) {
    const previous = defenseWaveConfig(level - 1);
    const next = defenseWaveConfig(level);
    assert.ok(next.count > previous.count && next.health > previous.health && next.speed > previous.speed);
    assert.ok(next.interval < previous.interval);
  }
});

test('endless Tower Defense waves add pressure beyond eight without unbounded spawn rates or enemy stats', () => {
  const opening = defenseWaveConfig(8);
  const next = defenseWaveConfig(9);
  assert.ok(next.count > opening.count && next.health > opening.health);
  assert.ok(next.speed > opening.speed && next.interval < opening.interval);
  assert.ok(next.championHealth > opening.championHealth);
  for (const level of [12, 100, 10000, Number.MAX_SAFE_INTEGER]) {
    const wave = defenseWaveConfig(level);
    assert.ok(wave.count >= next.count && wave.count <= 64);
    assert.ok(wave.health >= next.health && wave.health <= 25);
    assert.ok(wave.championHealth >= next.championHealth && wave.championHealth <= 62);
    assert.ok(wave.speed >= next.speed && wave.speed <= .161);
    assert.ok(wave.interval >= .519 && wave.interval <= next.interval);
    const theme = campaignEnvironment('defense', level);
    assert.ok([theme.light, theme.shade, theme.accent].every(color => color >= 0 && color <= 0xffffff));
  }
});
test('campaign environments have repeatable art variations even after the opening region cycle', () => {
  for (const kind of ['kingdom', 'treasure', 'defense']) {
    const environments = Array.from({ length: 20 }, (_, i) => campaignEnvironment(kind, i + 1));
    assert.equal(new Set(environments.map(theme => theme.accent)).size, environments.length);
    assert.deepEqual(campaignEnvironment(kind, 14), environments[13]);
    assert.notEqual(environments[0].name, environments[1].name);
    if (kind !== 'kingdom') assert.equal(environments[1].alternate, true);
  }
});

test('Treasure Hunt fire traps warn before igniting and deal damage with brief protection', () => {
  assert.equal(treasureFireState(0), 'active');
  assert.equal(treasureFireState(1), 'warning');
  assert.equal(treasureFireState(1.7), 'safe');
  assert.equal(treasureFireState(2.6), 'active');
  assert.deepEqual(resolveTreasureFireContact(3, 0, 'active'), { lives: 2, graceSeconds: 1.1, hit: true, gameOver: false });
  assert.deepEqual(resolveTreasureFireContact(2, .6, 'active'), { lives: 2, graceSeconds: .6, hit: false, gameOver: false });
  assert.deepEqual(resolveTreasureFireContact(1, 0, 'active'), { lives: 0, graceSeconds: 1.1, hit: true, gameOver: true });
  assert.equal(resolveTreasureFireContact(3, 0, 'warning').hit, false);
});

test('Racing Rivals applies throttle, braking and directional steering', () => {
  const still = { x: 100, y: 100, heading: 0, velocity: 0 };
  const accelerated = stepRacingCar(still, 0, 1, 1);
  assert.equal(accelerated.velocity, 175);
  assert.ok(accelerated.x > still.x);
  const turned = stepRacingCar(accelerated, 1, 1, .25);
  assert.ok(turned.heading > accelerated.heading);
  const braked = stepRacingCar({ ...accelerated, velocity: 100 }, 0, -1, .2);
  assert.ok(braked.velocity < accelerated.velocity);
});

test('Racing Rivals counts laps only after all ordered checkpoints', () => {
  assert.deepEqual(advanceRaceCheckpoints(0, 0, .2, .3, 90), { lap: 0, nextCheckpoint: 1, lapCompleted: false });
  assert.deepEqual(advanceRaceCheckpoints(0, 3, .9, .05, 90), { lap: 1, nextCheckpoint: 0, lapCompleted: true });
  assert.deepEqual(advanceRaceCheckpoints(0, 2, .9, .05, 90), { lap: 0, nextCheckpoint: 2, lapCompleted: false });
  assert.deepEqual(advanceRaceCheckpoints(0, 3, .9, .05, 0), { lap: 0, nextCheckpoint: 3, lapCompleted: false });
  assert.deepEqual(advanceRaceCheckpoints(0, 0, .01, .99, 90), { lap: 0, nextCheckpoint: 0, lapCompleted: false });
  assert.deepEqual(advanceRaceCheckpoints(0, 0, .2, .6, 90), { lap: 0, nextCheckpoint: 1, lapCompleted: false });
});

test('Racing Rivals runs one checkpointed lap on each of three distinct closed tracks', () => {
  assert.equal(RACE_TRACKS.length, 3);
  assert.equal(new Set(RACE_TRACKS.map(track => JSON.stringify(track.points))).size, 3);
  let lap = 0, nextCheckpoint = 0;
  for (const [index, { points }] of RACE_TRACKS.entries()) {
    assert.deepEqual(points[0], points.at(-1));
    assert.ok(raceTrackLength(points) > 3200);
    assert.ok(points.every(([x, y]) => x >= 0 && x <= 1600 && y >= 0 && y <= 900));
    let previous = .02;
    for (const current of [.3, .6, .9, .02]) {
      const state = advanceRaceCheckpoints(lap, nextCheckpoint, previous, current, 100);
      lap = state.lap;
      nextCheckpoint = state.nextCheckpoint;
      previous = current;
    }
    assert.equal(lap, index + 1);
    assert.equal(nextCheckpoint, 0);
  }
});

test('Racing Rivals uses a long closed course with room for full-size straights', () => {
  assert.deepEqual(RACE_TRACK_PATH[0], RACE_TRACK_PATH.at(-1));
  assert.ok(raceTrackLength() > 3750, `track length was ${raceTrackLength()}`);
  assert.ok(Math.max(...RACE_TRACK_PATH.map(([x]) => x)) >= 1500);
});

test('grid movement stays inside map bounds', () => {
  assert.deepEqual(moveGridPlayer({ x: 0, y: 0 }, -1, -1), { x: 0, y: 0 });
  assert.deepEqual(moveGridPlayer({ x: 9, y: 6 }, 1, 1), { x: 9, y: 6 });
});

test('Zombie Survival contact removes one zombie, costs one of three hearts, and grants brief invulnerability', () => {
  const firstHit = resolveSurvivalContact(SURVIVAL_STARTING_LIVES, 0, true);
  assert.deepEqual(firstHit, { lives: 2, graceSeconds: SURVIVAL_DAMAGE_GRACE_SECONDS, destroyZombie: true, gameOver: false });
  assert.equal(resolveSurvivalContact(firstHit.lives, firstHit.graceSeconds, true).destroyZombie, false);
  const finalHit = resolveSurvivalContact(1, 0, true);
  assert.equal(finalHit.lives, 0);
  assert.equal(finalHit.destroyZombie, true);
  assert.equal(finalHit.gameOver, true);
  assert.equal(resolveSurvivalContact(3, 0, false).lives, 3);
});

test('Zombie Survival normal fire requires the fire control to be held', () => {
  assert.deepEqual(stepSurvivalWeapon(0, 1 / 60, false), { cooldown: 0, shotTimes: [] });
  assert.deepEqual(stepSurvivalWeapon(0, 1 / 60, true), { cooldown: SURVIVAL_SHOT_INTERVAL - 1 / 60, shotTimes: [0] });
  assert.deepEqual(stepSurvivalWeapon(SURVIVAL_SHOT_INTERVAL, 0.1, true), { cooldown: 0.12, shotTimes: [] });
  const next = stepSurvivalWeapon(0.12, 0.12, true);
  assert.deepEqual(next.shotTimes, [0.12]);
  assert.ok(Math.abs(next.cooldown - SURVIVAL_SHOT_INTERVAL) < 1e-9);
  assert.deepEqual(stepSurvivalWeapon(0.1, 0.1, false), { cooldown: 0, shotTimes: [] });
});

test('Zombie Survival held fire keeps the same cadence across fast and slow frames', () => {
  function shotTimes(frameCount, interval) {
    const dt = 1 / frameCount;
    let cooldown = 0;
    const times = [];
    for (let frame = 0; frame < frameCount; frame++) {
      const weapon = stepSurvivalWeapon(cooldown, dt, true, interval);
      cooldown = weapon.cooldown;
      times.push(...weapon.shotTimes.map(time => Math.round((frame * dt + time) * 1000)));
    }
    return times;
  }

  const rapid = [0, 90, 180, 270, 360, 450, 540, 630, 720, 810, 900, 990];
  assert.deepEqual(shotTimes(60, SURVIVAL_RAPID_SHOT_INTERVAL), rapid);
  assert.deepEqual(shotTimes(5, SURVIVAL_RAPID_SHOT_INTERVAL), rapid);
  assert.deepEqual(shotTimes(5, SURVIVAL_SHOT_INTERVAL), [0, 220, 440, 660, 880]);
  assert.deepEqual(stepSurvivalWeapon(.21, .09, true, SURVIVAL_RAPID_SHOT_INTERVAL).shotTimes, [.09]);
});

test('Zombie Survival shots hit targets at point blank and between projectile updates', () => {
  const from = { x: 100, y: 100 }, to = { x: 127, y: 100 };
  assert.equal(survivalShotHits(from, to, { x: 103, y: 100 }, 12), true);
  assert.equal(survivalShotHits(from, to, { x: 113, y: 100 }, 12), true);
  assert.equal(survivalShotHits(from, to, { x: 113, y: 114 }, 12), false);
});
test('Tower Defense rejects roads, overlapping placements, low balance and map edges', () => {
  const towers = [{ x: 300, y: 100 }];
  const road = (x, y) => Math.abs(y - 200) < 20;
  assert.equal(canPlaceDefenseTower(100, 100, 40, towers, road), true);
  assert.equal(canPlaceDefenseTower(100, 200, 100, towers, road), false);
  assert.equal(canPlaceDefenseTower(310, 100, 100, towers, road), false);
  assert.equal(canPlaceDefenseTower(100, 100, 39, towers, road), false);
  assert.equal(canPlaceDefenseTower(5, 100, 100, towers, road), false);
});

test('Tower Defense towers have distinct roles and affordable three-step upgrades', () => {
  const dart = defenseTowerStats('dart', 1), mortar = defenseTowerStats('mortar', 1), frost = defenseTowerStats('frost', 1);
  assert.equal(dart.cost, 40);
  assert.ok(mortar.splash > 0);
  assert.ok(frost.slowDuration > 0);
  assert.ok(defenseTowerStats('dart', 2).range > dart.range);
  assert.ok(defenseTowerStats('dart', 2).cooldown < dart.cooldown);
  assert.equal(defenseUpgradeCost(1), 45);
  assert.equal(defenseUpgradeCost(2), 75);
  assert.equal(canUpgradeDefenseTower({ level: 1 }, 45), true);
  assert.equal(canUpgradeDefenseTower({ level: 2 }, 74), false);
  assert.equal(canUpgradeDefenseTower({ level: 3 }, 100), false);
});
