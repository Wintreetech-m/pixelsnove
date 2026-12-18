export const gameGuides = {
  'kingdom-builder': {
    unit: 'Contract', levels: null,
    steps: [
      'Read the contract above the map. Start with a cottage, farm, and watchtower in Mill Meadow.',
      'Select Cottage, Farm, or Watchtower, then click or tap a marked plot.',
      'Place farms near cottages. A nearby farm can supply up to two watchtowers.',
      'Contracts replenish wood. Every build uses a permit, and late contracts leave less wood for extra work.',
      'After every twenty contracts, a new district opens with fresh plots, wood, and permits. Your score carries forward.',
      'A failed contract can be retried from its opening village. Select Play next level after completing a contract.',
    ],
  },
  'racing-rivals': {
    unit: 'Track', levels: 3,
    steps: [
      'Hold W or ↑ to accelerate and S or ↓ to brake. Steer with A/D or ←/→.',
      'On touch screens, hold the directional buttons to accelerate and steer together.',
      'Pass all three checkpoints on every lap. Forest Circuit and Canyon Loop take two laps each. Alpine Switchbacks takes three.',
      'Qualify in the top three, then top two, then first. Retry the same track after a loss, or select Play next level after qualifying.',
    ],
  },
  'zombie-survival': {
    unit: 'Wave', levels: null,
    steps: [
      'Move with WASD, the arrow keys, or the directional pad.',
      'Hold Space to fire, or hold F to fire faster. On touch screens, hold RAPID FIRE. Shots aim at the nearest zombie when one is in the arena.',
      'Clear a wave and select Play next level when you are ready. After wave five, new arena variations and tougher zombies keep coming.',
      'Keep moving and pick up hearts when they drop. Runners close in quickly, Stalkers weave, and Brutes charge from nearby.',
      'If you lose your last heart, choose Retry wave to replay that wave.',
    ],
  },
  'puzzle-master': {
    unit: 'Level', levels: null,
    steps: [
      'Select a jewel, then select one directly above, below, or beside it.',
      'Line up at least three matching jewels. Falling jewels can cause additional matches.',
      'Reach the score, matching-swap, and Power Match targets before you run out of moves.',
      'A swap that clears at least four gems or starts a cascade earns one Power Match and 20 bonus points.',
      'Retry a failed board from its opening layout. Select Play next level after a win to unlock a new board. There is no final board.',
    ],
  },
  'treasure-hunt': {
    unit: 'Temple', levels: null,
    steps: [
      'Move one tile at a time with WASD, the arrow keys, or the directional pad.',
      'Collect every coin and the golden key. Begin with eight coins and look for more in later temples.',
      'Watch the floor warnings and dodge cannon fire. When the lock turns into a green arrow, step onto that gate.',
      'You start each temple with three hearts. Retry restores the current temple. After a clear, select Play next level to enter the next temple. There is no final temple.',
    ],
  },
  'tower-defense': {
    unit: 'Wave', levels: null,
    steps: [
      'Choose Dart, Mortar, or Frost, then click or tap clear ground near the road.',
      'Mortars damage groups and Frost towers slow enemies. Select a placed tower to upgrade it.',
      'Use coins earned from enemies to protect the gate. The first wave sends 18 enemies, and later waves add faster and tougher foes.',
      'Clear a wave to unlock the next one, then select Play next level. The waves continue as long as you can defend the gate.',
      'A retry restores your towers, coins, and gate to the start of that wave.',
    ],
  },
};

export function getLevelBreak(previousLevel, { level, over }) {
  return !over && Number.isInteger(level) && level > previousLevel
    ? { completed: previousLevel, next: level }
    : null;
}
