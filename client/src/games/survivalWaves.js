export const SURVIVAL_ACTIVE_LIMIT = 40;

export const SURVIVAL_WAVES = [
  { arena: 'Rainy Intersection', art: 'zombie-survival-night.webp', type: 'Drifter', count: 18, interval: 1.04, hp: 2, speed: 34, hue: 0, accent: 0x91b789, scale: .07 },
  { arena: 'Rail Depot', art: 'survival-rail-depot.webp', type: 'Runner', count: 21, interval: .94, hp: 2, speed: 50, hue: -28, accent: 0xffaa62, scale: .059 },
  { arena: 'Overgrown Greenhouse', art: 'survival-greenhouse.webp', type: 'Stalker', count: 24, interval: .84, hp: 3, speed: 57, hue: 52, accent: 0xb5f87a, scale: .068 },
  { arena: 'Frozen Quarantine', art: 'survival-quarantine.webp', type: 'Armored', count: 27, interval: .74, hp: 4, speed: 62, hue: 161, accent: 0xa1ddff, scale: .081 },
  { arena: 'Redlight Foundry', art: 'survival-foundry.webp', type: 'Brute', count: 30, interval: .64, hp: 5, speed: 69, hue: -62, accent: 0xff8495, scale: .098 },
];

const ENDLESS_ARCHETYPES = [2, 0, 3, 1, 4];
const SECTOR_NAMES = ['Blackout', 'Floodlight', 'Ashfall', 'Overgrowth', 'Lockdown'];

export function getSurvivalWave(level) {
  const original = SURVIVAL_WAVES[level - 1];
  if (original) return original;

  const index = level - SURVIVAL_WAVES.length - 1;
  const stage = SURVIVAL_WAVES[ENDLESS_ARCHETYPES[index % ENDLESS_ARCHETYPES.length]];
  const pressure = (index + 1) / (index + 9);
  const hue = (level * 137.508) % 360;
  return {
    ...stage,
    arena: `${SECTOR_NAMES[index % SECTOR_NAMES.length]} Sector ${level}`,
    type: `Elite ${stage.type}`,
    behavior: stage.type,
    variant: level,
    hue,
    count: 30 + Math.round(7 * Math.log2(index + 2)),
    interval: .64 - .32 * pressure,
    hp: 5 + Math.min(5, Math.floor((index + 2) / 3)),
    speed: 69 + 28 * pressure,
  };
}

export function survivalWaveAttempt(checkpoint) {
  const { level, score, hp, player } = checkpoint;
  const stage = getSurvivalWave(level);
  return {
    level, score, hp, player: { ...player }, stage,
    waveRemaining: stage.count,
    spawn: level === 1 ? 1 : 1.5,
  };
}

export function survivalSpawnPoint(index, wave, player, width, height) {
  const fraction = .09 + ((index * 37 + wave * 23) % 83) / 100;
  const x = width * fraction;
  const y = 54 + (height - 90) * fraction;
  const edges = [{ x: 10, y }, { x, y: 54 }, { x: width - 10, y }, { x, y: height - 17 }];
  return edges
    .map((_, offset) => edges[(index + wave + offset) % edges.length])
    .find(point => Math.hypot(point.x - player.x, point.y - player.y) >= 170);
}

export function survivalPursuit(type, distance, age) {
  if (type === 'Stalker') return { steering: distance > 82 ? .34 * Math.sin(age * 5) : 0, speedBonus: 0 };
  if (type === 'Brute') return { steering: 0, speedBonus: distance > 54 && distance < 146 ? 23 : 0 };
  return { steering: 0, speedBonus: 0 };
}
