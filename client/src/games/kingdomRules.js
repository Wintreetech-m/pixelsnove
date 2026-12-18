export const KINGDOM_WIDTH = 1280;
export const KINGDOM_HEIGHT = 720;
export const KINGDOM_PERMITS = 39;
export const KINGDOM_FARM_CAPACITY = 2;

// Plot centers follow the three clearings in the illustrated map.
export const KINGDOM_PLOTS = [
  [334, 449], [392, 440], [449, 432], [494, 458],
  [283, 493], [342, 492], [401, 489], [459, 480], [521, 494],
  [313, 535], [374, 539], [435, 537],
  [654, 365], [719, 357], [784, 363],
  [574, 401], [637, 406], [703, 400], [771, 400], [840, 393], [904, 405],
  [591, 444], [655, 454], [721, 448], [787, 449], [857, 435],
  [700, 509], [774, 500], [851, 492], [928, 496],
  [545, 568], [623, 555], [704, 556], [787, 549], [872, 548], [964, 548],
  [593, 617], [689, 619], [780, 608], [864, 604],
];

export const KINGDOM_BUILDINGS = {
  house: { name: 'Cottage', wood: 7, description: 'Supports farms in the same clearing.' },
  farm: { name: 'Farm', wood: 9, description: 'Build near a cottage. Each farm can supply two watchtowers.' },
  tower: { name: 'Watchtower', wood: 15, description: 'Build near a farm with a free supply slot.' },
};

const MILL = 'Mill Meadow';
const CASTLE = 'Castle Green';
const SOUTH = 'South Field';
const CLEARINGS = [MILL, CASTLE, SOUTH];

export const KINGDOM_CONTRACTS = [
  [['house', MILL], ['farm', MILL], ['tower', MILL]],
  [['house', CASTLE], ['house', CASTLE]],
  [['farm', CASTLE], ['tower', CASTLE]],
  [['farm', SOUTH], ['tower', SOUTH]],
  [['house', SOUTH], ['farm', MILL]],
  [['tower', MILL], ['house', CASTLE]],
  [['farm', CASTLE], ['farm', SOUTH]],
  [['tower', SOUTH], ['house', MILL]],
  [['tower', CASTLE], ['house', SOUTH]],
  [['farm', MILL], ['tower', CASTLE]],
  [['tower', MILL], ['house', SOUTH]],
  [['farm', SOUTH]],
  [['house', CASTLE]],
  [['tower', SOUTH]],
  [['house', MILL], ['farm', CASTLE]],
  [['house', SOUTH], ['tower', MILL]],
  [['tower', CASTLE]],
  [['tower', SOUTH]],
  [['house', MILL], ['farm', SOUTH]],
  [['farm', MILL], ['tower', CASTLE], ['tower', SOUTH]],
];

const districtContracts = [
  KINGDOM_CONTRACTS,
  [1, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 11, 13, 14, 15, 17, 16, 18, 19].map(index => KINGDOM_CONTRACTS[index]),
  [0, 1, 3, 2, 4, 5, 6, 7, 8, 9, 10, 12, 11, 13, 14, 15, 16, 17, 18, 19].map(index => KINGDOM_CONTRACTS[index]),
];

export function kingdomDistrict(level) {
  return Math.floor((level - 1) / KINGDOM_CONTRACTS.length) + 1;
}

function contractsForDistrict(level) {
  return districtContracts[(kingdomDistrict(level) - 1) % districtContracts.length];
}

function contractIndex(level) {
  return (level - 1) % KINGDOM_CONTRACTS.length;
}

export function kingdomPlotClearing(index) {
  if (index < 12) return MILL;
  return index < 26 ? CASTLE : SOUTH;
}

export function kingdomContractReward(level) {
  const funding = kingdomContract({ level }).reduce((wood, [type]) => wood + kingdomBuildingCost(type, level), 0);
  const index = contractIndex(level);
  return funding + (index < 9 ? 3 : index < 15 ? 0 : -5);
}

export function kingdomBuildingCost(type, level) {
  return KINGDOM_BUILDINGS[type].wood + Math.min(8, Math.floor((level - 1) / 5));
}

function createDistrict() {
  return {
    buildings: new Map([[27, 'house']]), towerSupplies: new Map(),
    wood: 65, permits: KINGDOM_PERMITS,
  };
}

export function createKingdom() {
  return {
    ...createDistrict(), score: 0, level: 1, completedTasks: [], result: null,
    message: 'Build a cottage, farm, and watchtower in Mill Meadow. Keep the three plots close together.',
  };
}

export function kingdomContract(state) {
  return contractsForDistrict(state.level)[contractIndex(state.level)];
}

function remainingTasks(state) {
  return kingdomContract(state).filter((_, index) => !state.completedTasks.includes(index));
}

function futureTasks(level) {
  return contractsForDistrict(level).slice(contractIndex(level) + 1).flat();
}

export function kingdomSparePermits(state) {
  return state.permits - remainingTasks(state).length - futureTasks(state.level).length;
}

export function kingdomFarmLoad(state, index) {
  let load = 0;
  for (const farm of state.towerSupplies.values()) {
    if (farm === index) load++;
  }
  return load;
}

function distanceBetweenPlots(a, b) {
  const [x, y] = KINGDOM_PLOTS[a];
  const [otherX, otherY] = KINGDOM_PLOTS[b];
  return Math.hypot(x - otherX, y - otherY);
}

function nearbyBuildings(state, index, type, radius) {
  const clearing = kingdomPlotClearing(index);
  return [...state.buildings].filter(([site, building]) =>
    building === type && kingdomPlotClearing(site) === clearing && distanceBetweenPlots(index, site) <= radius
  ).map(([site]) => site);
}

export function kingdomPlacement(state, index, type) {
  if (state.result) return { error: 'This run has ended.' };
  if (!Number.isInteger(index) || !KINGDOM_PLOTS[index] || !Object.hasOwn(KINGDOM_BUILDINGS, type)) return { error: 'Choose a building and a plot.' };
  if (state.buildings.has(index)) return { error: 'That plot is occupied.' };
  if (state.permits < 1) return { error: 'There are no build permits left.' };
  if (state.wood < kingdomBuildingCost(type, state.level)) return { error: 'There is not enough wood for this building.' };

  if (type === 'farm' && !nearbyBuildings(state, index, 'house', 130).length) {
    return { error: 'Build the farm near a cottage in the same clearing.' };
  }

  let supply;
  if (type === 'tower') {
    const farms = nearbyBuildings(state, index, 'farm', 142);
    if (!farms.length) return { error: 'Build the watchtower near a farm in the same clearing.' };
    supply = farms.filter(farm => kingdomFarmLoad(state, farm) < KINGDOM_FARM_CAPACITY)
      .sort((a, b) => distanceBetweenPlots(index, a) - distanceBetweenPlots(index, b))[0];
    if (supply === undefined) return { error: 'Nearby farms already supply two towers each.' };
  }

  const clearing = kingdomPlotClearing(index);
  const task = kingdomContract(state).findIndex(([requiredType, requiredClearing], taskIndex) =>
    requiredType === type && requiredClearing === clearing && !state.completedTasks.includes(taskIndex)
  );
  return { task, supply };
}

function checkCampaignLoss(state) {
  if (kingdomSparePermits(state) < 0) return 'Too few permits remain to finish the royal contracts.';
  if (state.wood < kingdomBuildingCost('house', state.level)) return 'The treasury is out of wood. Completing contracts funds construction.';

  const tasks = [...remainingTasks(state), ...futureTasks(state.level)];
  for (const clearing of CLEARINGS) {
    const open = KINGDOM_PLOTS.filter((_, index) => kingdomPlotClearing(index) === clearing && !state.buildings.has(index)).length;
    if (open < tasks.filter(([, site]) => site === clearing).length) {
      return `There is not enough land left in ${clearing} for its contracts.`;
    }
  }

  if (kingdomSparePermits(state) === 0 && !remainingTasks(state).some(([type]) =>
    KINGDOM_PLOTS.some((_, index) => kingdomPlacement(state, index, type).task >= 0)
  )) {
    return 'The remaining permits cannot cover a support building and every contract.';
  }

  return null;
}

export function buildKingdomPlot(state, index, type) {
  if (state.result || state.buildings.has(index)) return state;
  const placement = kingdomPlacement(state, index, type);
  if (placement.error) return { ...state, message: placement.error };

  const building = KINGDOM_BUILDINGS[type];
  const buildings = new Map(state.buildings).set(index, type);
  const towerSupplies = placement.supply === undefined ? state.towerSupplies : new Map(state.towerSupplies).set(index, placement.supply);
  const completedTasks = placement.task < 0 ? state.completedTasks : [...state.completedTasks, placement.task];
  const complete = completedTasks.length === kingdomContract(state).length;
  const level = complete ? state.level + 1 : state.level;
  const newDistrict = kingdomDistrict(level) > kingdomDistrict(state.level);
  const reward = complete ? kingdomContractReward(state.level) : 0;
  const next = {
    ...state, buildings, towerSupplies,
    wood: state.wood - kingdomBuildingCost(type, state.level) + reward, permits: state.permits - 1,
    score: state.score + (placement.task < 0 ? 5 : 20) + (complete ? 30 : 0),
    level,
    completedTasks: complete ? [] : completedTasks,
    message: newDistrict ? `Contract ${state.level} fulfilled. District ${kingdomDistrict(level)} is ready with fresh plots and supplies.`
      : complete ? `Contract ${state.level} fulfilled · +${reward} wood`
      : placement.task < 0 ? `${building.name} built as support · one spare permit spent`
      : `${building.name} built for the current contract`,
    ...(newDistrict ? createDistrict() : {}),
  };

  const loss = checkCampaignLoss(next);
  if (loss) return { ...next, level: state.level, completedTasks, result: 'lost', message: loss };
  return next;
}
