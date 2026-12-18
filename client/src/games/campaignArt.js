const seasons = [
  { light: 0xc7e8a1, shade: 0x263428, accent: 0xffc86b, effect: 'pollen' },
  { light: 0xffb16d, shade: 0x593042, accent: 0xff9266, effect: 'embers' },
  { light: 0xb3e8ff, shade: 0x263a73, accent: 0x82e9ff, effect: 'snow' },
  { light: 0xe7b8fa, shade: 0x341c58, accent: 0xcf9cff, effect: 'stars' },
  { light: 0xb5ead1, shade: 0x173e43, accent: 0x71ffe0, effect: 'mist' },
];

const regionNames = {
  kingdom: ['Spring Meadow', 'Harvest Vale', 'Winter Court', 'Moonlit Keep', 'Mistwood'],
  treasure: ['Jade Temple', 'Sunken Ember Shrine', 'Moonstone Sanctuary', 'Astral Crypt', 'Mistfall Ruins'],
  defense: ['Dusk Bastion', 'Red Canyon', 'Frostwatch', 'Midnight Citadel', 'Fogbound Gate'],
};

const environmentOrder = {
  treasure: [0, 2, 1, 3, 4],
};

export const campaignBackdrops = {
  treasure: '/game-art/treasure-moonstone.webp',
  defense: '/game-art/defense-red-canyon.webp',
};

export function mixCampaignColors(a, b, blend) {
  const mix = shift => Math.round(((a >> shift) & 255) * (1 - blend) + ((b >> shift) & 255) * blend);
  return (mix(16) << 16) | (mix(8) << 8) | mix(0);
}

export function campaignEnvironment(kind, level) {
  const position = (level - 1) % seasons.length;
  const index = environmentOrder[kind]?.[position] ?? position;
  const palette = seasons[index];
  const variation = Math.floor((level - 1) / seasons.length) % (seasons.length * 2);
  const reflectedLight = seasons[(index + variation) % seasons.length];
  return {
    ...palette,
    shade: mixCampaignColors(palette.shade, reflectedLight.shade, variation * .11),
    light: mixCampaignColors(palette.light, reflectedLight.light, variation * .1),
    accent: mixCampaignColors(palette.accent, variation % 2 ? 0xfff0dd : palette.shade, variation * .045),
    name: regionNames[kind][index],
    alternate: kind === 'defense' ? index === 1 || index === 3 : index === 2 || index === 3,
  };
}

export function paintCampaignEnvironment(graphics, width, height, level, theme) {
  graphics.clear();
  const strength = level === 1 ? .06 : .24 + (level % 3) * .035;
  graphics.fillStyle(theme.shade, strength).fillRect(0, 0, width, height);
  graphics.fillStyle(theme.light, strength * .42).fillRect(0, 0, width, height);
  const lightX = (level % 2 ? .12 : .88) * width;
  graphics.fillStyle(theme.light, strength * .15).fillEllipse(lightX, height * .15, width * .72, height * .62);

  // Keep weather along the edges so the playfield and its markers remain legible.
  let seed = Math.imul(level, 0x45d9f3b) >>> 0;
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  for (let i = 0; i < 38; i++) {
    const edge = next() * width * .16;
    const x = i % 2 ? width - edge : edge;
    const y = 40 + next() * (height - 76);
    const size = 1 + next() * 2;
    if (theme.effect === 'mist') {
      graphics.fillStyle(theme.light, .035).fillEllipse(x, y, size * 90, size * 15);
    } else if (theme.effect === 'snow') {
      graphics.fillStyle(0xe3f7ff, .64).fillCircle(x, y, size);
      graphics.fillStyle(0xceeaff, .10).fillEllipse(x, y + 5, size * 24, size * 5);
    } else {
      graphics.fillStyle(theme.accent, .19).fillCircle(x, y, size * 2.7);
      graphics.fillStyle(theme.light, .77).fillCircle(x, y, size);
    }
  }
}
