import { mixCampaignColors } from './campaignArt.js';

const chapters = [
  { rooms: ['jade', 'amethyst', 'jade', 'amethyst', 'jade'], base: 0x0b342e, accents: [0x61e6c4, 0xcba3ff, 0xffbc64, 0xa4d5ff, 0xd3f37f] },
  { rooms: ['coral', 'jade', 'coral', 'glacier', 'coral'], base: 0x09334f, accents: [0x55def8, 0xf2a1c4, 0x6df5cf, 0xabb3ff, 0x7ac1ff] },
  { rooms: ['volcano', 'eclipse', 'volcano', 'amethyst', 'volcano'], base: 0x341822, accents: [0xffa652, 0xfb5976, 0xe5c45d, 0xf097c1, 0xff774b] },
  { rooms: ['sky', 'jade', 'sky', 'amethyst', 'sky'], base: 0x28244f, accents: [0xffb3cc, 0x9bc7ff, 0xc5e78a, 0xe7b2ff, 0xffcd7f] },
  { rooms: ['glacier', 'coral', 'glacier', 'sky', 'glacier'], base: 0x142e57, accents: [0x8fe4ff, 0xe0f7ff, 0x91f4c7, 0xb9a6f9, 0x72b8ff] },
  { rooms: ['eclipse', 'volcano', 'eclipse', 'amethyst', 'eclipse'], base: 0x361d30, accents: [0xffce6c, 0xcca3ff, 0xff8c8f, 0x9bdce3, 0xf0cfaa] },
];

const puzzleRooms = {
  jade: 'Jade Gallery',
  amethyst: 'Amethyst Observatory',
  coral: 'Sunken Palace',
  volcano: 'Obsidian Foundry',
  sky: 'Sky Garden',
  glacier: 'Glacier Library',
  eclipse: 'Eclipse Sanctuary',
};

export const puzzleBackdropAssets = Object.keys(puzzleRooms)
  .filter(room => room !== 'jade')
  .map(room => [`puzzle-${room}`, `/game-art/puzzle-${room}.webp`]);

export function puzzleTheme(level) {
  const chapterIndex = Math.floor((level - 1) / 5);
  const chapter = chapters[chapterIndex % chapters.length];
  const variant = (level - 1) % 5;
  const room = chapter.rooms[variant];
  const circuit = Math.floor(chapterIndex / chapters.length) % chapters.length;
  const color = chapters[(chapterIndex + circuit) % chapters.length].accents[variant];
  const accent = mixCampaignColors(chapter.accents[variant], color, circuit * .085);
  return {
    name: puzzleRooms[room],
    texture: room === 'jade' ? 'map' : `puzzle-${room}`,
    accent,
    shade: mixCampaignColors(chapter.base, accent, .15),
    variant,
  };
}

export function paintPuzzleBackdrop(graphics, theme) {
  const { accent, shade, variant } = theme;
  graphics.clear();
  graphics.fillStyle(shade, .19).fillRect(0, 0, 800, 450);
  graphics.fillStyle(accent, .07).fillRect(0, 0, 800, 450);
  graphics.fillStyle(0x090d1b, .75).fillRoundedRect(230, 45, 337, 337, 14);
  graphics.lineStyle(2, accent, .72).strokeRoundedRect(230, 45, 337, 337, 14);
  graphics.lineStyle(1, accent, .28).strokeRoundedRect(235, 50, 327, 327, 10);

  // The inlays and lantern positions change within each room.
  for (const side of [-1, 1]) {
    const x = 400 + side * (204 + variant * 8);
    const y = 150 + (variant % 3) * 54;
    for (let ring = 3; ring > 0; ring--) {
      graphics.fillStyle(accent, .04).fillCircle(x, y, ring * (14 + variant * 4));
    }
    graphics.lineStyle(1, accent, .52).strokeCircle(x, y, 18 + variant * 4);
    graphics.fillStyle(accent, .85).fillPoints([
      { x, y: y - 15 }, { x: x + 7, y }, { x, y: y + 15 }, { x: x - 7, y },
    ], true);
    for (let mark = 0; mark <= variant; mark++) {
      graphics.fillStyle(accent, .6).fillCircle(x, y + 32 + mark * 9, 2);
    }
  }
}
