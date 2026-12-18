import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildKingdomPlot, createKingdom, kingdomBuildingCost, kingdomContract, kingdomDistrict, kingdomPlacement,
  kingdomFarmLoad, kingdomSparePermits, KINGDOM_CONTRACTS, KINGDOM_PERMITS,
} from './kingdomRules.js';

test('the opening contract needs a cottage, farm and watchtower before rewarding or advancing', () => {
  const start = createKingdom();
  const built = buildKingdomPlot(start, 0, 'house');
  assert.equal(start.buildings.size, 1);
  assert.equal(built.buildings.get(0), 'house');
  assert.deepEqual([built.level, built.wood, built.permits], [1, 58, KINGDOM_PERMITS - 1]);
  assert.equal(kingdomSparePermits(built), 2);
  assert.equal(buildKingdomPlot(built, 0, 'house'), built);
  const farm = buildKingdomPlot(built, 5, 'farm');
  assert.equal(farm.level, 1);
  const cleared = buildKingdomPlot(farm, 10, 'tower');
  assert.deepEqual([cleared.level, cleared.wood, cleared.permits], [2, 68, KINGDOM_PERMITS - 3]);
  assert.ok(kingdomBuildingCost('tower', 20) > kingdomBuildingCost('tower', 1));
});

test('farms and towers need nearby support in their own clearing', () => {
  const start = createKingdom();
  const rejected = buildKingdomPlot(start, 25, 'farm');
  assert.match(rejected.message, /near a cottage/);
  assert.equal(rejected.buildings, start.buildings);
  assert.equal(rejected.permits, start.permits);
  const cottage = buildKingdomPlot(start, 0, 'house');
  assert.match(kingdomPlacement(cottage, 10, 'tower').error, /near a farm/);
  assert.match(kingdomPlacement(cottage, 8, 'farm').error, /near a cottage/);
  const farm = buildKingdomPlot(cottage, 5, 'farm');
  assert.equal(kingdomPlacement(farm, 10, 'tower').supply, 5);
});

test('a farm can supply two towers and another tower needs another farm', () => {
  const kingdom = {
    ...createKingdom(),
    buildings: new Map([[0, 'house'], [5, 'farm'], [10, 'tower'], [4, 'tower']]),
    towerSupplies: new Map([[10, 5], [4, 5]]),
  };
  assert.equal(kingdomFarmLoad(kingdom, 5), 2);
  assert.match(kingdomPlacement(kingdom, 1, 'tower').error, /already supply two towers/);
});

test('extra work spends spare permits and too much extra work ends the run', () => {
  let kingdom = createKingdom();
  for (const plot of [12, 13]) kingdom = buildKingdomPlot(kingdom, plot, 'house');
  assert.equal(kingdom.level, 1);
  assert.equal(kingdomSparePermits(kingdom), 0);
  assert.equal(kingdom.result, null);
  const lost = buildKingdomPlot(kingdom, 26, 'house');
  assert.equal(lost.result, 'lost');
  assert.match(lost.message, /Too few permits/);
  assert.equal(buildKingdomPlot(lost, 0, 'house'), lost);
});

test('reserving too few plots in a clearing ends the run before the later contracts', () => {
  const kingdom = buildKingdomPlot(createKingdom(), 4, 'house');
  assert.equal(kingdom.result, null);
  const lost = buildKingdomPlot(kingdom, 7, 'house');
  assert.equal(lost.result, 'lost');
  assert.match(lost.message, /not enough land left in Mill Meadow/);
});

test('a support building can exhaust the treasury even when permits remain', () => {
  const kingdom = { ...createKingdom(), wood: 7 };
  assert.match(kingdomPlacement(kingdom, 0, 'tower').error, /not enough wood/);
  const lost = buildKingdomPlot(kingdom, 12, 'house');
  assert.equal(lost.wood, 0);
  assert.equal(lost.result, 'lost');
  assert.match(lost.message, /treasury is out of wood/);
});

test('a planned village can complete repeated districts and start the next contract with fresh resources', () => {
  const plan = [
    [0, 'house'], [5, 'farm'], [10, 'tower'], [25, 'house'], [23, 'house'], [19, 'farm'], [14, 'tower'],
    [26, 'farm'], [32, 'tower'], [38, 'house'], [2, 'farm'], [15, 'house'], [8, 'tower'],
    [33, 'farm'], [24, 'farm'], [9, 'house'], [39, 'tower'], [18, 'tower'], [31, 'house'],
    [17, 'tower'], [11, 'farm'], [3, 'tower'], [35, 'house'], [34, 'farm'], [20, 'house'], [29, 'tower'],
    [12, 'farm'], [7, 'house'], [4, 'tower'], [36, 'house'], [13, 'tower'], [28, 'tower'],
    [1, 'house'], [30, 'farm'], [6, 'farm'], [16, 'tower'], [37, 'tower'],
  ];
  let offset = 0;
  const plans = KINGDOM_CONTRACTS.map(contract => {
    const nextOffset = offset + contract.length;
    const builds = plan.slice(offset, nextOffset);
    offset = nextOffset;
    return builds;
  });
  for (const start of [1, 121]) {
    let kingdom = { ...createKingdom(), level: start };
    for (let level = start; level < start + 80; level++) {
      const previous = kingdom;
      const builds = plans[KINGDOM_CONTRACTS.indexOf(kingdomContract(kingdom))];
      for (const [plot, type] of builds) {
        assert.ok(kingdomPlacement(kingdom, plot, type).task >= 0, `contract ${kingdom.level}: ${type} at plot ${plot}`);
        kingdom = buildKingdomPlot(kingdom, plot, type);
      }
      assert.equal(kingdom.level, level + 1);
      assert.equal(kingdom.result, null);
      assert.equal(kingdom.score, previous.score + 20 * builds.length + 30);
      if (level % 20 === 0) {
        assert.equal(kingdomDistrict(kingdom.level), kingdomDistrict(level) + 1);
        assert.equal(kingdom.permits, KINGDOM_PERMITS);
        assert.equal(kingdom.wood, 65);
        assert.deepEqual([...kingdom.buildings], [[27, 'house']]);
        assert.equal(kingdom.towerSupplies.size, 0);
      }
    }
  }
  assert.notEqual(kingdomContract({ level: 21 }), kingdomContract(createKingdom()));
});
