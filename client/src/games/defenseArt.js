import { DEFENSE_ROAD, DEFENSE_ROAD_WIDTH, pointOnDefenseRoad } from './defenseRoad.js';
import { mixCampaignColors } from './campaignArt.js';

const towerColors = { dart: 0xae91f0, mortar: 0xeeb56d, frost: 0x81e4f4 };
export const defenseRobotVariants = {
  grunt: { texture: 'defense-robot', height: 42 },
  runner: { texture: 'defense-robot-green', height: 38, color: [94, 238, 91] },
  armored: { texture: 'defense-robot-blue', height: 48, color: [66, 165, 255] },
  boss: { texture: 'defense-robot-purple', height: 60, color: [201, 110, 255] },
};

export function createDefenseRobotTextures(textures) {
  const base = defenseRobotVariants.grunt.texture;
  if (!textures.exists(base)) return;
  const source = textures.get(base).getSourceImage();

  for (const { texture, color } of Object.values(defenseRobotVariants)) {
    if (!color || textures.exists(texture)) continue;
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(source, 0, 0);
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const { data } = image;
    for (let pixel = 0; pixel < data.length; pixel += 4) {
      const red = data[pixel];
      const green = data[pixel + 1];
      const blue = data[pixel + 2];
      // Keep the yellow eyes, dark outlines, and silver claws in the original colors.
      if (data[pixel + 3] === 0 || red < 42 || red <= green * 1.55 || red <= blue * 1.55) continue;
      const brightness = red / 255;
      data[pixel] = color[0] * brightness;
      data[pixel + 1] = color[1] * brightness;
      data[pixel + 2] = color[2] * brightness;
    }
    ctx.putImageData(image, 0, 0);
    textures.addCanvas(texture, canvas);
  }
}

export function paintDefenseRoad(graphics) {
  graphics.lineStyle(DEFENSE_ROAD_WIDTH + 13, 0x0a191d, .52).strokePoints(DEFENSE_ROAD);
  graphics.lineStyle(DEFENSE_ROAD_WIDTH + 4, 0x76654e, 1).strokePoints(DEFENSE_ROAD);
  graphics.lineStyle(DEFENSE_ROAD_WIDTH, 0x9c8462, 1).strokePoints(DEFENSE_ROAD);
  graphics.lineStyle(DEFENSE_ROAD_WIDTH - 11, 0xac946f, 1).strokePoints(DEFENSE_ROAD);

  for (let index = 1; index < 138; index++) {
    const { x, y } = pointOnDefenseRoad(index / 138);
    const color = index % 3 === 0 ? 0xf1d6a3 : 0x7d6549;
    graphics.fillStyle(color,.37).fillRect(x+(index*11%21)-10,y+(index*17%27)-13,2+index%3,1+index%2);
  }

  for (let index = 2; index < 83; index++) {
    const point = pointOnDefenseRoad(index / 83);
    const next = pointOnDefenseRoad((index + 1) / 83);
    const angle = Math.atan2(next.y - point.y, next.x - point.x);
    for (const side of [-1, 1]) {
      const x = point.x - Math.sin(angle) * 20 * side;
      const y = point.y + Math.cos(angle) * 20 * side;
      graphics.save().translateCanvas(x, y).rotateCanvas(angle);
      graphics.fillStyle(0x3d3b37, .8).fillRoundedRect(-4.5, -1.8, 9, 5, 1);
      graphics.fillStyle(index % 4 ? 0x9a9480 : 0xc4b195, .88).fillRoundedRect(-4.5, -2.9, 9, 4.5, 1);
      graphics.restore();
    }
  }

  const entrance = pointOnDefenseRoad(.016);
  graphics.fillStyle(0x55412b, .92).fillCircle(entrance.x, entrance.y, 10);
  graphics.lineStyle(2, 0xffe4a3, 1)
    .lineBetween(entrance.x-4,entrance.y,entrance.x+4,entrance.y)
    .lineBetween(entrance.x,entrance.y-4,entrance.x+4,entrance.y)
    .lineBetween(entrance.x,entrance.y+4,entrance.x+4,entrance.y);

  const gate = pointOnDefenseRoad(1);
  const left = gate.x-34;
  const top = gate.y-35;
  graphics.fillStyle(0x162523, 1).fillRoundedRect(left-5,top,39,70,4);
  graphics.fillStyle(0x596e74, 1).fillRect(left,top+5,34,15).fillRect(left,top+50,34,15);
  graphics.fillStyle(0xb7beba, 1).fillRect(left,top+5,27,3).fillRect(left,top+50,27,3);
  graphics.fillStyle(0x493d36, 1).fillRect(left+15,top+20,19,30);
  for (let x = left + 17; x < gate.x; x += 5) {
    graphics.fillStyle(0xa68058, 1).fillRect(x,top+20,2,30);
  }
  for (const y of [top+13,top+57]) {
    graphics.fillStyle(0xffb24e, .22).fillCircle(left+7,y,12);
    graphics.fillStyle(0xffbb69, 1).fillCircle(left+7,y,4);
    graphics.fillStyle(0xffedb6, 1).fillCircle(left+7,y,2);
  }
}

export function drawDefenseTower(graphics, x, y, type, level = 1, scale = 1, banner = towerColors[type]) {
  const color = mixCampaignColors(towerColors[type], banner, .34);
  graphics.save().translateCanvas(x,y).scaleCanvas(scale,scale);
  graphics.fillStyle(0x071116,.66).fillEllipse(2,16,51,18);
  graphics.fillStyle(0x17232f,1).fillEllipse(0,9,43,25);
  graphics.fillStyle(0x465665,1).fillEllipse(0,4,43,24);
  graphics.fillStyle(0x263442,1).fillEllipse(0,3,36,18);
  graphics.lineStyle(1,color,.75).strokeEllipse(0,4,41,22);
  graphics.fillStyle(banner, .85).fillTriangle(-17,4,-12,10,-7,5).fillTriangle(17,4,12,10,7,5);

  switch(type){
    case 'dart':
      graphics.fillStyle(0x332348,1).fillRoundedRect(-9,-13,18,22,4);
      graphics.fillStyle(0x8160af,1).fillRect(-7,-10,5,16);
      graphics.lineStyle(8,0x2a1c3b,1).lineBetween(-19,-24,0,-12).lineBetween(0,-12,19,-24);
      graphics.lineStyle(4,color,1).lineBetween(-19,-24,0,-13).lineBetween(0,-13,19,-24);
      graphics.lineStyle(1,0xf8ecff,1).lineBetween(-19,-24,0,-19).lineBetween(0,-19,19,-24);
      graphics.fillStyle(0xe6bcff,1).fillCircle(-19,-24,2.5).fillCircle(19,-24,2.5);
      graphics.fillStyle(0xf6e4ff,1).fillRect(-1,-31,2,21).fillTriangle(-4,-28,4,-28,0,-35);
      break;
    case 'mortar':
      graphics.fillStyle(0x563724,1).fillRoundedRect(-15,-9,30,18,5);
      graphics.fillStyle(0xcb844e,1).fillCircle(-10,1,5).fillCircle(10,1,5);
      graphics.lineStyle(22,0x342925,1).lineBetween(-7,-1,6,-24);
      graphics.lineStyle(16,0xb16c43,1).lineBetween(-8,-4,6,-24);
      graphics.lineStyle(3,0xffce86,1).lineBetween(-11,-7,0,-22);
      graphics.fillStyle(color,1).fillEllipse(7,-24,23,15);
      graphics.fillStyle(0x4a2b28,1).fillEllipse(7,-24,17,9);
      graphics.fillStyle(0xffce86,1).fillEllipse(7,-23,8,3);
      break;
    case 'frost':
      graphics.fillStyle(color,.27).fillEllipse(0,-9,43,35);
      graphics.fillStyle(0x3984a8,1).fillTriangle(-13,-11,0,-36,13,-11).fillTriangle(-13,-11,13,-11,0,5);
      graphics.fillStyle(color,1).fillTriangle(-13,-11,0,-36,1,3);
      graphics.fillStyle(0xebffff,1).fillTriangle(0,-36,12,-16,0,-12);
      graphics.fillStyle(0xacf6ff,1).fillTriangle(-17,4,-18,-13,-7,5).fillTriangle(7,5,18,-17,17,4);
      graphics.fillStyle(0xf0ffff,1).fillCircle(-18,-21,1.5).fillCircle(19,-27,1.5);
      break;
  }

  for(let index=0;index<level;index++){
    graphics.fillStyle(0xffdb92,1).fillCircle((index-(level-1)/2)*7,14,2);
  }
  graphics.restore();
}

function drawDefenseHealth(g, x, y, enemy, slowed) {
  g.fillStyle(0x16131c).fillRoundedRect(x - 10, y, 20, 4, 2);
  g.fillStyle(slowed ? 0x82e9ff : 0x93e4a2)
    .fillRoundedRect(x - 10, y, 20 * Math.max(0, enemy.hp / enemy.maxHp), 4, 2);
}

export function drawDefenseEnemy(g, x, y, enemy, slowed, accent, clock) {
  if (enemy.sprite) {
    const bob = Math.sin(enemy.t * 265) * 1.7;
    const { sprite } = enemy;
    sprite.setPosition(x, y + 9 + bob);
    const footprint = sprite.displayWidth * .77;
    g.fillStyle(0x191d2c, .64).fillEllipse(x, y + 11, footprint, 9);
    if (slowed) g.lineStyle(2, 0x63e2fd, .95).strokeEllipse(x, y + 10, footprint + 5, 13);
    drawDefenseHealth(g, x, y - sprite.displayHeight * .87 + 3, enemy, slowed);
    return;
  }

  const boss = enemy.variant === 'boss';
  const armored = enemy.variant === 'armored' || boss;
  const runner = enemy.variant === 'runner';
  const scale = boss ? 1.42 : armored ? 1.14 : runner ? .92 : 1;
  const color = slowed ? 0x63e2fd : mixCampaignColors(boss ? 0xa13c53 : runner ? 0x578246 : 0x984853, accent, .41);
  const stride = Math.sin(clock * 17 + enemy.t * 90) * 3;
  g.save().translateCanvas(x, y).scaleCanvas(scale, scale);
  g.fillStyle(0x191d2c, .64).fillEllipse(1, 11, 26, 9);
  g.fillStyle(0x1e202d).fillRoundedRect(-6, 3 + stride, 5, 9, 2).fillRoundedRect(2, 3 - stride, 5, 9, 2);
  g.fillStyle(0x24223b).fillTriangle(-8,-11,-11,9,9,8);
  g.fillStyle(color).fillRoundedRect(-8,-10,16,17,4);
  g.fillStyle(0xdccaaa).fillRoundedRect(-6,-21,12,12,4);
  g.fillStyle(armored ? 0xc5bcc9 : color).fillRoundedRect(-7,-24,14,9,3);
  g.fillStyle(0x222237).fillRect(-5,-18,10,2);
  g.fillStyle(0xffdf8c).fillCircle(-2,-17,1).fillCircle(2,-17,1);
  if (armored) {
    g.fillStyle(0x34384b).fillRoundedRect(5,-7,10,13,3);
    g.lineStyle(1.5, color).strokeRoundedRect(5,-7,10,13,3);
    g.fillStyle(0xf8d98c).fillCircle(10,-1,2);
  }
  if (runner) g.fillStyle(accent).fillTriangle(-4,-10,-17,-8,-4,-5);
  if (boss) g.fillStyle(0xffcc76).fillTriangle(-9,-21,-7,-31,-2,-23).fillTriangle(2,-23,7,-31,9,-21);
  drawDefenseHealth(g, 0, -34, enemy, slowed);
  g.restore();
}
