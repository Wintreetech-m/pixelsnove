export function puzzleLevelConfig(level) {
  const stage = Math.max(1, Math.floor(level));
  const opening = Math.min(stage, 30);
  const laterBoards = stage - opening;
  const pressure = laterBoards / (laterBoards + 22);
  return {
    goal: 590 + (opening - 1) * 34 + Math.ceil(160 * pressure),
    moves: 26 - Math.floor((opening - 1) / 6),
    minimumMatches: 9 + Math.floor((opening - 1) / 3) + Math.floor(2 * pressure),
    minimumPowerMatches: 1 + Math.floor((opening - 1) / 6) + Math.floor(3 * pressure),
  };
}

export function puzzleAttemptResult(config, score, matches, powerMatches, moves) {
  if (score >= config.goal && matches >= config.minimumMatches && powerMatches >= config.minimumPowerMatches) return 'cleared';
  return moves <= 0 ? 'failed' : 'playing';
}

export function puzzleRandomForLevel(level) {
  let seed = (Math.imul(level, 0x45d9f3b) ^ Math.imul(Math.floor(level / 0x100000000), 0x9e3779b1)) >>> 0;
  return max => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 0x100000000 * max);
  };
}

export function treasureRelicsForLevel(level, count = 8, cells = 70) {
  let seed = (Math.max(1, Math.floor(level)) * 0x45d9f3b) >>> 0;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const relics = new Set();
  while (relics.size < Math.min(count, cells)) relics.add(Math.floor(next() * cells));
  return [...relics].sort((a, b) => a - b);
}

const TREASURE_WIDTH = 10;
const TREASURE_HEIGHT = 7;
export const TREASURE_FIRE_CYCLE_SECONDS = 2.6;
export const TREASURE_DAMAGE_GRACE_SECONDS = 1.1;

export function treasureFireState(time, phase = 0) {
  const cycle = TREASURE_FIRE_CYCLE_SECONDS;
  const position = ((time + phase) % cycle + cycle) % cycle;
  if (position < .9) return 'active';
  if (position < 1.6) return 'warning';
  return 'safe';
}

export function resolveTreasureFireContact(lives, graceSeconds, fireState) {
  if (fireState !== 'active' || graceSeconds > 0 || lives <= 0) return { lives: Math.max(0, lives), graceSeconds: Math.max(0, graceSeconds), hit: false, gameOver: lives <= 0 };
  const remaining = Math.max(0, lives - 1);
  return { lives: remaining, graceSeconds: TREASURE_DAMAGE_GRACE_SECONDS, hit: true, gameOver: remaining === 0 };
}

export function treasureReachableCells(walls, start = 0, width = TREASURE_WIDTH, height = TREASURE_HEIGHT) {
  const blocked = walls instanceof Set ? walls : new Set(walls);
  const seen = new Set(blocked.has(start) ? [] : [start]);
  const queue = [...seen];
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const at = queue[cursor], x = at % width, y = Math.floor(at / width);
    for (const next of [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, y > 0 ? at - width : -1, y < height - 1 ? at + width : -1]) {
      if (next >= 0 && !blocked.has(next) && !seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return [...seen].sort((a, b) => a - b);
}

export function createTreasureLevel(level, width = TREASURE_WIDTH, height = TREASURE_HEIGHT) {
  const stage = Math.max(1, Math.floor(level));
  const opening = Math.min(20, stage);
  const laterTemples = stage - opening;
  const pressure = laterTemples / (laterTemples + 24);
  const last = width * height - 1;
  let seed = (Math.imul(stage, 0x45d9f3b) ^ Math.imul(Math.floor(stage / 0x100000000), 0x9e3779b1)) >>> 0;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
  const candidates = Array.from({ length: last - 1 }, (_, i) => i + 1);
  for (let i = candidates.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [candidates[i], candidates[j]] = [candidates[j], candidates[i]]; }
  const walls = new Set();
  const wallGoal = 12 + Math.floor((opening - 1) / 2) + Math.floor(5 * pressure);
  const coinCount = Math.min(8 + Math.floor((opening - 1) / 5) + Math.floor(3 * pressure), last - 2);
  const neededReachable = Math.min(last + 1, coinCount + 7);
  for (const cell of candidates) {
    if (walls.size >= wallGoal) break;
    const attempt = new Set([...walls, cell]);
    const reachable = treasureReachableCells(attempt, 0, width, height);
    if (reachable.includes(last) && reachable.length >= neededReachable) walls.add(cell);
  }
  const reachable = treasureReachableCells(walls, 0, width, height).filter(cell => cell !== 0 && cell !== last);
  const items = [...reachable];
  for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
  const key = items.pop();
  const relics = items.slice(0, coinCount).sort((a, b) => a - b);
  const objectiveCells = new Set([0, last, key, ...relics]);
  const fireCells = reachable.filter(cell => !objectiveCells.has(cell));
  for (let i = fireCells.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [fireCells[i], fireCells[j]] = [fireCells[j], fireCells[i]]; }
  const fireCount = 2 + Math.floor((opening - 1) / 4) + Math.floor(2 * pressure);
  const fires = fireCells.slice(0, fireCount).map(cell => ({ cell, phase: (cell * .173) % TREASURE_FIRE_CYCLE_SECONDS })).sort((a, b) => a.cell - b.cell);
  const leftRows = [1, 2, 3, 4, 5, 6];
  const rightRows = [5, 4, 6, 3, 2, 1];
  const cannonRows = [];
  for (let i = 0; i < 5; i++) cannonRows.push({ side: 'left', row: leftRows[i] }, { side: 'right', row: rightRows[i] });
  if (stage >= 10) cannonRows.push({ side: 'left', row: leftRows[5] }, { side: 'right', row: rightRows[5] });
  const cannonCount = cannonRows.length, cannonInterval = 7.8 - (opening - 1) * .105 - .9 * pressure;
  const cannonSpacing = cannonInterval / cannonCount;
  const cannons = cannonRows.map((cannon, i) => ({ ...cannon, phase: .4 + i * cannonSpacing, interval: cannonInterval }));
  const projectileSpeed = 195 + (opening - 1) * 3 + 60 * pressure;
  return { start: 0, exit: last, walls: [...walls].sort((a, b) => a - b), key, relics, fires, cannons, projectileSpeed };
}

export function moveTreasurePlayer(player, dx, dy, walls, width = TREASURE_WIDTH, height = TREASURE_HEIGHT) {
  const x = Math.max(0, Math.min(width - 1, player.x + Math.sign(dx)));
  const y = dx ? player.y : Math.max(0, Math.min(height - 1, player.y + Math.sign(dy)));
  const next = y * width + x;
  return (walls instanceof Set ? walls : new Set(walls)).has(next) ? player : { x, y };
}

export function treasureGateStatus(coins, collected, hasKey) {
  let coinsLeft = 0;
  for (const coin of coins) {
    if (!collected.has(coin)) coinsLeft++;
  }
  return { coinsLeft, needsKey: !hasKey, open: hasKey && coinsLeft === 0 };
}

export const RACE_TRACK_PATH = [
  [775,724],[976,724],[1206,724],[1340,713],[1410,682],[1461,622],[1497,530],
  [1514,434],[1506,344],[1488,290],[1457,241],[1411,208],[1357,190],[1287,182],
  [1110,182],[919,182],[727,182],[536,182],[344,182],[244,182],[192,189],
  [146,213],[116,245],[98,278],[94,309],[106,340],[137,365],[180,383],
  [236,400],[288,420],[327,448],[344,478],[344,518],[329,548],[297,573],
  [239,593],[181,614],[143,640],[120,674],[134,702],[168,719],[216,725],
  [411,724],[593,724],[775,724],
];

export const RACE_TRACKS = [
  { name: 'Forest Circuit', points: RACE_TRACK_PATH, laps: 2, qualifyingPlace: 3, livery: 0xfaa95e },
  {
    name: 'Canyon Loop',
    laps: 2, qualifyingPlace: 2, livery: 0x60e4d1,
    points: [
      [770,735],[980,735],[1200,698],[1380,570],[1450,440],[1420,265],
      [1300,166],[1100,161],[960,258],[860,345],[720,345],[585,235],
      [460,155],[300,150],[168,220],[135,365],[190,485],[295,543],
      [437,562],[510,636],[550,709],[620,735],[770,735],
    ],
  },
  {
    name: 'Alpine Switchbacks',
    laps: 3, qualifyingPlace: 1, livery: 0xca8afa,
    points: [
      [790,745],[1030,745],[1240,745],[1390,695],[1450,555],[1450,333],
      [1390,180],[1270,136],[1150,155],[1090,250],[1090,436],[1025,510],
      [918,506],[870,419],[868,247],[811,151],[683,138],[508,145],
      [318,146],[180,194],[134,319],[136,543],[186,684],[312,736],[540,745],[790,745],
    ],
  },
];

export function racingAttemptResult(track, lap, rivalProgress) {
  if (lap < track.laps) return null;
  const place = 1 + rivalProgress.filter(progress => progress >= track.laps).length;
  return { place, qualified: place <= track.qualifyingPlace };
}

export function raceTrackLength(points = RACE_TRACK_PATH) {
  return points.slice(1).reduce((length, point, i) => length + Math.hypot(point[0] - points[i][0], point[1] - points[i][1]), 0);
}

export function stepRacingCar({ x, y, heading, velocity }, steering, throttle, dt) {
  const acceleration = throttle > 0 ? 175 : throttle < 0 ? 300 : 55;
  let nextVelocity = Math.max(0, Math.min(190, velocity + throttle * acceleration * dt));
  if (!throttle) nextVelocity = Math.max(0, nextVelocity - 32 * dt);
  const turnScale = Math.max(.15, Math.min(1.5, nextVelocity / 80));
  const nextHeading = heading + steering * dt * turnScale * 1.9;
  return {
    x: x + Math.cos(nextHeading) * nextVelocity * dt,
    y: y + Math.sin(nextHeading) * nextVelocity * dt,
    heading: nextHeading,
    velocity: nextVelocity,
  };
}

export const RACE_CHECKPOINTS = [.25, .5, .75];

export function advanceRaceCheckpoints(lap, nextCheckpoint, previousT, currentT, velocity) {
  let next = nextCheckpoint;
  if (currentT - previousT < .5 && next < RACE_CHECKPOINTS.length &&
    previousT < RACE_CHECKPOINTS[next] && currentT >= RACE_CHECKPOINTS[next]) next++;
  const lapCompleted = velocity > 12 && next === RACE_CHECKPOINTS.length && previousT > .86 && currentT < .14;
  if (lapCompleted) return { lap: lap + 1, nextCheckpoint: 0, lapCompleted: true };
  return { lap, nextCheckpoint: next, lapCompleted: false };
}

export function moveGridPlayer(player, dx, dy, width = 10, height = 7) {
  return {
    x: Math.max(0, Math.min(width - 1, player.x + Math.sign(dx))),
    y: Math.max(0, Math.min(height - 1, player.y + Math.sign(dy))),
  };
}

export const DEFENSE_TOWER_TYPES = {
  dart: { label: 'Dart', cost: 40, color: 0x9b76f6, range: 96, cooldown: .42, damage: 1, projectileSpeed: 350 },
  mortar: { label: 'Mortar', cost: 65, color: 0xf2a34b, range: 124, cooldown: 1.3, damage: 2, projectileSpeed: 230, splash: 38 },
  frost: { label: 'Frost', cost: 55, color: 0x64d7f2, range: 108, cooldown: .88, damage: 1, projectileSpeed: 300, slowDuration: 1.7 },
};

export function defenseWaveConfig(level) {
  const opening = Math.min(level, 8);
  const laterWaves = level - opening;
  const pressure = laterWaves / (laterWaves + 12);
  return {
    count: 18 + (opening - 1) * 3 + Math.floor(25 * pressure),
    interval: 1.42 - (opening - 1) * .10 - .20 * pressure,
    speed: .075 + opening * .005 + .045 * pressure,
    health: 3 + opening + Math.floor(14 * pressure),
    championHealth: 12 + opening * 2 + Math.floor(34 * pressure),
  };
}

export function defenseTowerStats(type, level = 1) {
  const base = DEFENSE_TOWER_TYPES[type] || DEFENSE_TOWER_TYPES.dart;
  const tier = Math.max(1, Math.min(3, Math.floor(level)));
  return { ...base, level: tier, range: base.range + (tier - 1) * 12, cooldown: base.cooldown * (1 - .12 * (tier - 1)), damage: base.damage + tier - 1, splash: base.splash ? base.splash + (tier - 1) * 7 : 0 };
}

export function defenseUpgradeCost(level = 1) {
  return 45 + (Math.max(1, Math.floor(level)) - 1) * 30;
}

export function canUpgradeDefenseTower(tower, coins) {
  return Boolean(tower && tower.level < 3 && coins >= defenseUpgradeCost(tower.level));
}

export function canPlaceDefenseTower(x, y, coins, towers, onRoad, width = 800, height = 450, cost = DEFENSE_TOWER_TYPES.dart.cost) {
  return x > 22 && x < width - 22 && y > 54 && y < height - 48 && coins >= cost &&
    !onRoad(x, y) && !towers.some(t => Math.hypot(x - t.x, y - t.y) < 34);
}

export const SURVIVAL_STARTING_LIVES = 3;
export const SURVIVAL_DAMAGE_GRACE_SECONDS = 1.25;

export function resolveSurvivalContact(lives, graceSeconds, isTouching) {
  if (!isTouching || graceSeconds > 0 || lives <= 0) {
    return { lives: Math.max(0, lives), graceSeconds: Math.max(0, graceSeconds), destroyZombie: false, gameOver: lives <= 0 };
  }
  const remainingLives = Math.max(0, lives - 1);
  return {
    lives: remainingLives,
    graceSeconds: SURVIVAL_DAMAGE_GRACE_SECONDS,
    destroyZombie: true,
    gameOver: remainingLives === 0,
  };
}

export const SURVIVAL_SHOT_INTERVAL = 0.22;
export const SURVIVAL_RAPID_SHOT_INTERVAL = 0.09;

export function stepSurvivalWeapon(cooldown, deltaSeconds, firing, interval = SURVIVAL_SHOT_INTERVAL) {
  if (!firing) return { cooldown: 0, shotTimes: [] };

  const shotTimes = [];
  let nextShot = Math.min(cooldown, interval);
  while (nextShot <= deltaSeconds + 1e-9) {
    shotTimes.push(Math.min(nextShot, deltaSeconds));
    nextShot += interval;
  }
  return { cooldown: nextShot - deltaSeconds, shotTimes };
}

export function survivalShotHits(from, to, target, radius) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const projection = lengthSquared ? ((target.x - from.x) * dx + (target.y - from.y) * dy) / lengthSquared : 0;
  const t = Math.max(0, Math.min(1, projection));
  return Math.hypot(from.x + dx * t - target.x, from.y + dy * t - target.y) <= radius;
}
