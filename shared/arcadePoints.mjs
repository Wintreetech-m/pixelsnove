export const STARTER_POINTS = 40;
export const LEVEL_POINTS = 10;
export const POINT_GAME_LEVELS = Object.freeze({
  'kingdom-builder': null,
  'racing-rivals': 3,
  'zombie-survival': null,
  'puzzle-master': null,
  'treasure-hunt': null,
  'tower-defense': null,
});

export function usesLevelPoints(slug) {
  return Object.hasOwn(POINT_GAME_LEVELS, slug);
}

export function isPointGameLevel(slug, level) {
  return usesLevelPoints(slug) && Number.isSafeInteger(level) && level >= 1 &&
    (POINT_GAME_LEVELS[slug] === null || level <= POINT_GAME_LEVELS[slug]);
}

export function grantStarterPoints(user) {
  if (user.starterPointsGranted) return;
  user.credits = (user.credits ?? 0) + STARTER_POINTS;
  user.starterPointsGranted = true;
}

export function levelPointDebit(balance, alreadyCharged) {
  if (alreadyCharged) return { balance, charged: false };
  if (balance < LEVEL_POINTS) return null;
  return { balance: balance - LEVEL_POINTS, charged: true };
}
