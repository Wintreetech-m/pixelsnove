const TERRAIN = {
  2: { ground: 0x9b603e, light: 0xe9b06e, dark: 0x552e2a, shoulder: 0x713e2f, curb: 0xf17647 },
  3: { ground: 0x8ba7b5, light: 0xe2eef5, dark: 0x3b6375, shoulder: 0x4f7383, curb: 0x5abbe5 },
};

function paintTerrain(graphics, level, palette, width, height) {
  let seed = 7429 + level;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  graphics.fillStyle(palette.ground).fillRect(0, 0, width, height);
  for (let i = 0; i < 145; i++) {
    const x = random() * width, y = random() * height;
    graphics.fillStyle(i % 2 ? palette.light : palette.dark, .16)
      .fillEllipse(x, y, 52 + random() * 159, 13 + random() * 54);
  }
  for (let i = 0; i < 155; i++) {
    const x = random() * width, y = random() * height;
    const size = 8 + random() * 24;
    graphics.fillStyle(palette.dark, .39).fillEllipse(x + size * .33, y + size * .4, size * 2, size * .68);
    if (level === 3) {
      graphics.fillStyle(0x28515d).fillTriangle(x - size * .65, y + size * .4, x, y - size, x + size * .65, y + size * .4);
      graphics.fillStyle(0xd4ecf5, .88).fillTriangle(x - size * .3, y - size * .28, x, y - size, x + size * .3, y - size * .28);
    } else {
      graphics.fillStyle(palette.dark).fillEllipse(x, y, size * 1.55, size * .86);
      graphics.fillStyle(palette.light, .65).fillEllipse(x - size * .15, y - size * .19, size * 1.25, size * .49);
    }
  }
}

export function paintRacingTrack(graphics, level, path, points, width, height, checkpoints) {
  graphics.clear();
  const palette = TERRAIN[level];
  if (palette) {
    paintTerrain(graphics, level, palette, width, height);
    graphics.lineStyle(118, palette.shoulder, 1).strokePoints(points, true);
    graphics.lineStyle(106, 0xecdcc5, 1).strokePoints(points, true);
    graphics.lineStyle(96, 0x303842, 1).strokePoints(points, true);

    const marks = Math.ceil(path.getLength() / 23);
    for (let i = 0; i < marks; i += 2) {
      const a = path.getPointAt(i / marks);
      const b = path.getPointAt((i + 1) / marks);
      const aNormal = path.getTangentAt(i / marks);
      const bNormal = path.getTangentAt((i + 1) / marks);
      graphics.lineStyle(2, 0xf4eee4, .8).lineBetween(a.x, a.y, b.x, b.y);
      graphics.lineStyle(6, palette.curb, 1);
      for (const side of [-49, 49]) {
        graphics.lineBetween(a.x - aNormal.y * side, a.y + aNormal.x * side, b.x - bNormal.y * side, b.y + bNormal.x * side);
      }
    }
  }

  for (const checkpoint of checkpoints) {
    const point = path.getPointAt(checkpoint), tangent = path.getTangentAt(checkpoint);
    graphics.lineStyle(3, 0x9cd8ff, .68).lineBetween(
      point.x - tangent.y * 37, point.y + tangent.x * 37,
      point.x + tangent.y * 37, point.y - tangent.x * 37,
    );
  }

  if (!palette) return; // The forest artwork already includes the finish line.
  const start = points[0];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 2; col++) {
      graphics.fillStyle((row + col) % 2 ? 0x151722 : 0xfff3e1).fillRect(start.x - 9 + col * 9, start.y - 36 + row * 9, 9, 9);
    }
  }
}
