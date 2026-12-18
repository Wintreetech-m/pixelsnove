import Phaser from 'phaser';
import { campaignEnvironment, mixCampaignColors, paintCampaignEnvironment } from './campaignArt.js';
import {
  buildKingdomPlot, createKingdom, kingdomDistrict,
  KINGDOM_HEIGHT, KINGDOM_PLOTS, KINGDOM_WIDTH,
} from './kingdomRules.js';

const WALKWAYS = [
  [[188, 476], [238, 450], [330, 415], [473, 393], [523, 430], [586, 493], [510, 544], [410, 580]],
  [[388, 584], [478, 552], [601, 491], [716, 470], [857, 447], [934, 426], [1069, 503]],
  [[524, 393], [617, 364], [729, 316], [795, 333], [852, 371], [933, 405]],
];
const WALKER_COLORS = [0xcd6943, 0xebbc5e, 0x587fa1, 0xa77ca1, 0x559568];

export default class KingdomScene extends Phaser.Scene {
  constructor(notify, showKingdom) {
    super('kingdom');
    this.notify = notify;
    this.showKingdom = showKingdom;
    this.state = createKingdom();
    this.contractOpening = this.state;
    this.worldWidth = KINGDOM_WIDTH;
    this.worldHeight = KINGDOM_HEIGHT;
    this.startPaused = true;
    this.running = false;
    this.soundEnabled = true;
    this.elapsed = 0;
    this.buildEffects = [];
  }

  preload() {
    this.load.image('kingdom-map', '/game-art/kingdom-builder.webp');
  }

  create() {
    this.add.image(KINGDOM_WIDTH / 2, KINGDOM_HEIGHT / 2, 'kingdom-map');
    this.environmentArt = this.add.graphics();
    this.buildings = this.add.graphics();
    this.people = this.add.graphics();
    this.effects = this.add.graphics();
    this.walkways = WALKWAYS.map(path => new Phaser.Curves.Spline(path.map(([x, y]) => new Phaser.Math.Vector2(x, y))));
    this.isPaused = this.startPaused;
    this.running = true;
    this.drawEnvironment();
    this.drawBuildings();
    this.drawVillagers();
    this.publish();
  }

  get paused() { return this.isPaused; }
  set paused(value) {
    this.isPaused = value;
    if (this.running) this.showKingdom(this.state, this.isPaused);
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    return this.soundEnabled;
  }

  build(index, type) {
    if (!this.running || this.paused) return;
    const previous = this.state;
    this.state = buildKingdomPlot(previous, index, type);
    if (this.state === previous) return;
    if (this.state.level > previous.level && !this.state.result) {
      this.contractOpening = this.state;
      this.drawEnvironment();
    }
    if (this.state.buildings !== previous.buildings) {
      if (kingdomDistrict(this.state.level) !== kingdomDistrict(previous.level)) {
        this.buildEffects = [];
        this.effects.clear();
      } else {
        this.buildEffects.push({ index, start: this.elapsed });
      }
      this.drawBuildings();
      this.playBuildSound();
    }
    if (this.state.result) this.finish();
    else this.publish();
  }

  retryLevel() {
    if (this.running || this.state.result !== 'lost') return;
    this.state = this.contractOpening;
    this.buildEffects = [];
    this.effects.clear();
    this.running = true;
    this.isPaused = false;
    this.drawEnvironment();
    this.drawBuildings();
    this.drawVillagers();
    this.publish();
  }

  drawEnvironment() {
    this.environment = campaignEnvironment('kingdom', this.state.level);
    paintCampaignEnvironment(this.environmentArt, KINGDOM_WIDTH, KINGDOM_HEIGHT, this.state.level, this.environment);
  }

  playBuildSound() {
    const context = this.sound.context;
    if (!this.soundEnabled || context?.state !== 'running') return;
    const note = context.createOscillator();
    const volume = context.createGain();
    note.frequency.value = 523;
    volume.gain.setValueAtTime(.036, context.currentTime);
    volume.gain.exponentialRampToValueAtTime(.001, context.currentTime + .19);
    note.connect(volume);
    volume.connect(context.destination);
    note.onended = () => { note.disconnect(); volume.disconnect(); };
    note.start();
    note.stop(context.currentTime + .19);
  }

  publish(extra = {}) {
    const { score, level } = this.state;
    this.showKingdom(this.state, this.paused);
    this.notify({ score, level, hp: 5, ...extra });
  }

  finish(won = false) {
    if (!this.running) return;
    this.running = false;
    const { buildings, wood, permits, towerSupplies, result, message } = this.state;
    this.publish({
      over: true, won, levelFailed: result === 'lost', kingdomMessage: result ? message : null,
      state: { buildings: [...buildings], wood, permits, towerSupplies: [...towerSupplies] },
    });
  }

  drawBuildings() {
    this.buildings.clear();
    const placements = [...this.state.buildings].sort(([a], [b]) => KINGDOM_PLOTS[a][1] - KINGDOM_PLOTS[b][1]);
    for (const [index, type] of placements) {
      const [x, y] = KINGDOM_PLOTS[index];
      this.drawBuilding(x, y, type);
    }
  }

  drawBuilding(x, y, type) {
    const g = this.buildings;
    const trim = this.environment.accent;
    g.fillStyle(0x253522, .35).fillEllipse(x + 4, y + 4, 52, 19);
    if (type === 'farm') {
      g.fillStyle(0x695033, 1).fillPoints([
        { x: x - 32, y }, { x: x - 12, y: y - 18 }, { x: x + 31, y: y - 8 }, { x: x + 10, y: y + 10 },
      ], true);
      for (let row = 0; row < 5; row++) {
        const start = x - 27 + row * 8;
        const ground = y + row * 2;
        g.lineStyle(3, mixCampaignColors(0xe6af4b, trim, .48), 1).lineBetween(start, ground, start + 18, ground - 15);
        g.fillStyle(0xffdf74, 1).fillRect(start + 13, ground - 16, 4, 4).fillRect(start + 5, ground - 8, 3, 3);
      }
      return;
    }
    if (type === 'tower') {
      g.fillStyle(0x817a61, 1).fillRoundedRect(x - 13, y - 31, 26, 36, 4);
      g.fillStyle(0xd7c7a1, 1).fillRect(x - 12, y - 25, 16, 28);
      g.fillStyle(0xebd8a8, 1).fillRect(x - 15, y - 34, 30, 9);
      for (let notch = -14; notch <= 9; notch += 10) g.fillRect(x + notch, y - 39, 6, 10);
      g.fillStyle(0x63513e, 1).fillRoundedRect(x - 4, y - 8, 8, 12, 3);
      g.fillStyle(0x4f5145, 1).fillRect(x - 7, y - 19, 4, 6);
      g.lineStyle(2, 0x6a4e30, 1).lineBetween(x + 7, y - 49, x + 7, y - 34);
      g.fillStyle(trim, 1).fillTriangle(x + 7, y - 49, x + 23, y - 44, x + 7, y - 39);
      return;
    }

    g.fillStyle(0xb3895a, 1).fillRect(x - 19, y - 18, 39, 22);
    g.fillStyle(0xe8cb95, 1).fillRect(x - 19, y - 16, 28, 18);
    g.fillStyle(0x9e5226, 1).fillPoints([
      { x: x - 24, y: y - 16 }, { x: x - 5, y: y - 37 }, { x: x + 11, y: y - 34 },
      { x: x + 26, y: y - 16 }, { x: x + 8, y: y - 13 },
    ], true);
    g.fillStyle(mixCampaignColors(0xd78337, trim, .47), 1).fillTriangle(x - 23, y - 17, x - 5, y - 37, x + 9, y - 16);
    g.lineStyle(2, 0xf0a54c, .85).lineBetween(x - 13, y - 25, x + 19, y - 23);
    g.fillStyle(0x655039, 1).fillRect(x - 6, y - 11, 8, 14).fillRect(x + 12, y - 12, 5, 6);
    g.fillStyle(0xffdb82, 1).fillRect(x - 15, y - 12, 6, 6);
    g.fillStyle(0xb48058, 1).fillRect(x + 8, y - 38, 5, 13);
  }

  drawVillagers() {
    this.people.clear();
    WALKER_COLORS.forEach((color, index) => {
      const journey = (index * .35 + this.elapsed * (.035 + index * .002)) % 2;
      const position = this.walkways[index % this.walkways.length].getPoint(journey > 1 ? 2 - journey : journey);
      const { x, y } = position;
      const stride = Math.sin(this.elapsed * 15 + index) * 2;
      this.people.fillStyle(0x2d3924, .4).fillEllipse(x, y + 3, 13, 6);
      this.people.fillStyle(0x3c352a, 1).fillRect(x - 3, y - 1 + stride, 2, 4).fillRect(x + 1, y - 1 - stride, 2, 4);
      this.people.fillStyle(mixCampaignColors(color, this.environment.accent, .54), 1).fillRoundedRect(x - 5, y - 10, 10, 9, 2);
      this.people.fillStyle(0xf0c58b, 1).fillCircle(x, y - 13, 4);
      this.people.fillStyle(0x69472f, 1).fillRect(x - 5, y - 17, 10, 3);
    });
  }

  drawConstruction() {
    this.effects.clear();
    this.buildEffects = this.buildEffects.filter(({ index, start }) => {
      const progress = (this.elapsed - start) / .55;
      if (progress >= 1) return false;
      const [x, y] = KINGDOM_PLOTS[index];
      this.effects.lineStyle(2, 0xffebaa, 1 - progress).strokeEllipse(x, y, 21 + progress * 47, 8 + progress * 14);
      for (let i = 0; i < 4; i++) {
        this.effects.fillStyle(0xffefb6, 1 - progress).fillCircle(x - 12 + i * 8, y - progress * (15 + i * 8), 2);
      }
      return true;
    });
  }

  update(_, delta) {
    if (!this.running || this.paused) return;
    const seconds = Math.min(delta / 1000, .05);
    this.elapsed += seconds;
    this.drawVillagers();
    this.drawConstruction();
  }
}
