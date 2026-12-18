import React from 'react';
import { DEFENSE_TOWER_TYPES, defenseUpgradeCost } from './gameRules.js';
import './defenseConsole.css';

const towerRoles = { dart: 'Rapid fire', mortar: 'Area damage', frost: 'Slows enemies' };

export default function DefenseConsole({ view, scene }) {
  const { icons, selectedType, selectedTower, coins, paused, message } = view;
  const upgradeCost = selectedTower ? defenseUpgradeCost(selectedTower.level) : 0;
  const maxLevel = selectedTower?.level >= 3;

  return <section className="defense-console" aria-label="Tower controls">
    <div className="defense-console-heading">
      <h2>Build a tower</h2>
      <span className="defense-coins"><strong>{coins}</strong> coins</span>
    </div>
    <div className="defense-console-grid">
      {Object.entries(DEFENSE_TOWER_TYPES).map(([type, tower]) => (
        <button key={type} type="button" className={`defense-tower-card defense-tower-${type}`}
          aria-pressed={selectedType === type} disabled={paused} onClick={() => scene.pickDefenseTower(type)}>
          <img src={icons[type]} alt="" />
          <span className="defense-tower-copy">
            <strong>{tower.label}</strong>
            <span>{towerRoles[type]}</span>
            <span className={coins < tower.cost ? 'defense-cost-low' : 'defense-cost'}>{tower.cost} coins</span>
          </span>
        </button>
      ))}
      <button type="button" className="defense-upgrade-card" disabled={paused || !selectedTower || maxLevel || coins < upgradeCost}
        onClick={() => scene.upgradeDefenseTower()}>
        <strong>{maxLevel ? 'Max level' : 'Upgrade'}</strong>
        <span>{selectedTower ? `${DEFENSE_TOWER_TYPES[selectedTower.type].label} · Lv. ${selectedTower.level}` : 'Select a placed tower'}</span>
        {selectedTower && !maxLevel && <span className="defense-cost">{upgradeCost} coins</span>}
      </button>
    </div>
    <p className="defense-console-message" role="status">{message}</p>
  </section>;
}
