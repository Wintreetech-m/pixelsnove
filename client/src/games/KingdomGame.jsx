import React, { useState } from 'react';
import { Castle, Check, Hammer, House, ScrollText, Trees, Wheat } from 'lucide-react';
import { campaignEnvironment } from './campaignArt.js';
import {
  KINGDOM_BUILDINGS, KINGDOM_FARM_CAPACITY,
  KINGDOM_HEIGHT, KINGDOM_PLOTS, KINGDOM_WIDTH, kingdomBuildingCost, kingdomContract, kingdomContractReward,
  kingdomDistrict, kingdomFarmLoad, kingdomPlacement, kingdomPlotClearing, kingdomSparePermits,
} from './kingdomRules.js';
import './kingdom.css';

const DIRECTIONS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const BUILD_ICONS = { house: House, farm: Wheat, tower: Castle };
const CLEARING_LABELS = [[0, 29, 56.5], [12, 57, 46.5], [26, 66, 65.5]];

function nextPlot(index, [dx, dy]) {
  const [x, y] = KINGDOM_PLOTS[index];
  let closest = index;
  let best = Infinity;
  KINGDOM_PLOTS.forEach(([px, py], candidate) => {
    const forward = (px - x) * dx + (py - y) * dy;
    const across = Math.abs((px - x) * dy - (py - y) * dx);
    const distance = forward + across * 2;
    if (forward > 0 && distance < best) {
      closest = candidate;
      best = distance;
    }
  });
  return closest;
}

export default function KingdomGame({ mount, scene, view }) {
  const [focusedPlot, setFocusedPlot] = useState(0);
  const [selected, setSelected] = useState('house');
  const state = view?.state;
  const level = state?.level ?? 1;
  const district = kingdomDistrict(level);
  const contractReward = kingdomDistrict(level + 1) > district ? 'New district' : `+${kingdomContractReward(level)} wood`;
  const contract = state && kingdomContract(state);
  const ended = Boolean(state?.result);
  const completed = state?.completedTasks.length ?? 0;

  function movePlotFocus(event, index) {
    const direction = DIRECTIONS[event.key];
    if (!direction) return;
    event.preventDefault();
    event.currentTarget.parentElement.children[nextPlot(index, direction)]?.focus();
  }

  return <div className="kingdom-game">
    <div className="kingdom-banner">
      <div className="kingdom-wood">
        <Trees size={20} aria-hidden="true" />
        <span>Wood <strong>{state?.wood ?? '–'}</strong><small>Contract funding</small></span>
      </div>
      <div className="kingdom-mission">
        <div><ScrollText size={17} aria-hidden="true" /><strong>Contract {level}</strong></div>
        <progress aria-label="Current contract progress" value={completed} max={contract?.length ?? 1} />
        <small>{contract ? `District ${district} · ${campaignEnvironment('kingdom', level).name} · ${contractReward}` : ''}</small>
      </div>
    </div>
    {state && <div className="kingdom-objective">
      <ul className="kingdom-contract" aria-label="Current contract" aria-live="polite">
        {contract.map(([type, clearing], index) => {
          const done = state.completedTasks.includes(index);
          return <li key={index} data-complete={done}>
            {done && <Check size={13} aria-label="Complete" />}
            <span>{KINGDOM_BUILDINGS[type].name} · {clearing}</span>
          </li>;
        })}
      </ul>
      <span className="kingdom-permits"><strong>{state.permits} permits</strong> · {Math.max(0, kingdomSparePermits(state))} spare</span>
    </div>}
    <div className="kingdom-build-tools">
      <div className="kingdom-build-choices" role="group" aria-label="Choose a building">
        {Object.entries(KINGDOM_BUILDINGS).map(([type, building]) => {
          const Icon = BUILD_ICONS[type];
          return <button key={type} type="button" aria-pressed={selected === type} disabled={!state || view.paused || ended} onClick={() => setSelected(type)}>
            <Icon size={15} aria-hidden="true" />
            <span>{building.name} <small>{kingdomBuildingCost(type, level)} wood</small></span>
          </button>;
        })}
      </div>
      <span className="kingdom-build-hint">{KINGDOM_BUILDINGS[selected].description}</span>
    </div>
    <div className="kingdom-map-frame">
      <div className="kingdom-map">
        <div ref={mount} className="phaser-mount kingdom-map-canvas" />
        {CLEARING_LABELS.map(([plot, x, y]) => <span key={plot} className="kingdom-clearing-label" style={{ left: `${x}%`, top: `${y}%` }}>{kingdomPlotClearing(plot)}</span>)}
        {state && <div className="kingdom-plots" role="group" aria-label="Village building plots">
          {KINGDOM_PLOTS.map(([x, y], index) => {
            const building = state.buildings.get(index);
            const clearing = kingdomPlotClearing(index);
            const placement = building ? null : kingdomPlacement(state, index, selected);
            const load = building === 'farm' ? ` · Supplies ${kingdomFarmLoad(state, index)}/${KINGDOM_FARM_CAPACITY} watchtowers` : '';
            const label = building ? `${KINGDOM_BUILDINGS[building].name}${load}`
              : placement.error || `Build ${KINGDOM_BUILDINGS[selected].name} for ${kingdomBuildingCost(selected, level)} wood`;
            const plotLabel = `${clearing} · ${label}`;
            return <button
              key={index}
              type="button"
              style={{ left: `${x / KINGDOM_WIDTH * 100}%`, top: `${y / KINGDOM_HEIGHT * 100}%` }}
              tabIndex={focusedPlot === index ? 0 : -1}
              disabled={view.paused || ended}
              aria-disabled={Boolean(building)}
              data-buildable={placement ? !placement.error : undefined}
              onFocus={() => setFocusedPlot(index)}
              onKeyDown={event => movePlotFocus(event, index)}
              onClick={() => scene.current?.build(index, selected)}
              aria-label={`Plot ${index + 1} · ${plotLabel}`}
              title={plotLabel}
            />;
          })}
        </div>}
        {state && view.paused && <div className="kingdom-map-pause">Paused</div>}
      </div>
    </div>
    <p className="kingdom-dispatch" role="status">
      <Hammer size={16} aria-hidden="true" />
      <span>{state?.message ?? 'Preparing the village…'}</span>
    </p>
  </div>;
}
