export const DEFENSE_ROAD_WIDTH = 42;
const TOWER_CLEARANCE = 17;

const sections = [
  [[0,205], [72,205], [81,151], [165,151]],
  [[165,151], [258,151], [239,294], [342,294]],
  [[342,294], [444,294], [433,157], [548,157]],
  [[548,157], [625,157], [639,225], [713,225]],
  [[713,225], [743,225], [769,222], [800,222]],
];

function bezier(start, controlA, controlB, end, t) {
  const inverse = 1 - t;
  return start * inverse**3 + 3 * controlA * inverse**2 * t + 3 * controlB * inverse * t**2 + end * t**3;
}

const points = [{ x: 0, y: 205, distance: 0 }];
for (const section of sections) {
  const xValues = section.map(([x]) => x);
  const yValues = section.map(([,y]) => y);
  for (let sample = 1; sample <= 30; sample++) {
    const t = sample / 30;
    const x = bezier(...xValues, t);
    const y = bezier(...yValues, t);
    const previous = points.at(-1);
    points.push({ x, y, distance: previous.distance + Math.hypot(x - previous.x, y - previous.y) });
  }
}

export const DEFENSE_ROAD = points;
const roadLength = points.at(-1).distance;

export function pointOnDefenseRoad(progress) {
  const distance = Math.max(0, Math.min(1, progress)) * roadLength;
  let start = 0;
  let end = points.length - 1;
  while (end - start > 1) {
    const middle = Math.floor((start + end) / 2);
    if (points[middle].distance < distance) start = middle;
    else end = middle;
  }
  const a = points[start];
  const b = points[end];
  const fraction = (distance - a.distance) / (b.distance - a.distance);
  return { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction };
}

export function blocksDefenseTower(x, y) {
  const clearance = DEFENSE_ROAD_WIDTH / 2 + TOWER_CLEARANCE;
  return points.some((b, index) => {
    if (index === 0) return false;
    const a = points[index - 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const projection = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy);
    const nearest = Math.max(0, Math.min(1, projection));
    return Math.hypot(x - a.x - dx * nearest, y - a.y - dy * nearest) < clearance;
  });
}

export function advanceDefenseEnemy(enemy, elapsed, slowed) {
  enemy.t = Math.min(1, enemy.t + elapsed * enemy.speed * (slowed ? .5 : 1));
  const position = pointOnDefenseRoad(enemy.t);
  enemy.x = position.x;
  enemy.y = position.y;
  return position;
}
