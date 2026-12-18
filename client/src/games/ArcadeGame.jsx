import React,{useEffect,useRef,useState} from 'react';
import KingdomGame from './KingdomGame.jsx';
import KingdomScene from './KingdomScene.js';
import DefenseConsole from './DefenseConsole.jsx';
import Phaser from 'phaser';
import { advanceDefenseEnemy, blocksDefenseTower } from './defenseRoad.js';
import { createDefenseRobotTextures, defenseRobotVariants, drawDefenseEnemy, drawDefenseTower, paintDefenseRoad } from './defenseArt.js';
import { campaignBackdrops, campaignEnvironment, mixCampaignColors, paintCampaignEnvironment } from './campaignArt.js';
import { paintRacingTrack } from './racingArt.js';
import { SURVIVAL_ACTIVE_LIMIT, SURVIVAL_WAVES, survivalPursuit, survivalSpawnPoint, survivalWaveAttempt } from './survivalWaves.js';
import { paintSurvivalSector } from './survivalArenaArt.js';
import { arePuzzleNeighbors, createPuzzleBoard, easePuzzleSwap, findMatches, hasValidMove } from './puzzleLogic.js';
import { paintPuzzleBackdrop, puzzleBackdropAssets, puzzleTheme } from './puzzleArt.js';
import { defenseWaveConfig, puzzleAttemptResult, puzzleRandomForLevel, racingAttemptResult } from './gameRules.js';
import { advanceRaceCheckpoints, canPlaceDefenseTower, canUpgradeDefenseTower, createTreasureLevel, defenseTowerStats, defenseUpgradeCost, DEFENSE_TOWER_TYPES, moveGridPlayer, moveTreasurePlayer, puzzleLevelConfig, RACE_CHECKPOINTS, RACE_TRACKS, resolveSurvivalContact, resolveTreasureFireContact, stepRacingCar, stepSurvivalWeapon, survivalShotHits, SURVIVAL_RAPID_SHOT_INTERVAL, SURVIVAL_STARTING_LIVES, treasureFireState, treasureGateStatus } from './gameRules.js';

const WIDTH=800,HEIGHT=450;
const MAPS={racing:'/game-art/racing-rivals.webp',survival:'/game-art/zombie-survival-night.webp',puzzle:'/game-art/puzzle-master.webp',treasure:'/game-art/treasure-hunt-jade-temple.webp',defense:'/game-art/tower-defense-dusk.webp'};
const GEM=[0xf34c62,0xed42bb,0x38a8ff,0xf5c94d,0x53e0ba];
class ArcadeScene extends Phaser.Scene{
  constructor(kind,notify){super('arcade');this.kind=kind;this.notify=notify;this.worldWidth=kind==='racing'?1600:WIDTH;this.worldHeight=kind==='racing'?900:HEIGHT;this.uiScale=kind==='racing'?2:1;this.entities=[];this.towers=[];this.tiles=[];this.relics=new Set([5,13,22,31,39,48,56,65]);this.found=new Set();this.score=0;this.level=1;this.hp=5;this.coins=120;this.wood=40;this.running=false;this.paused=true;this.startPaused=true;this.clock=0;this.lastReport=0;this.touchButtons={up:false,down:false,left:false,right:false,fire:false};this.soundEnabled=true;this.selected=-1;}
  preload(){this.load.image('map',MAPS[this.kind]);if(this.kind==='defense')this.load.image('defense-robot','/game-art/defense-red-robot.webp');if(campaignBackdrops[this.kind])this.load.image('alternate-map',campaignBackdrops[this.kind]);if(this.kind==='puzzle')for(const [key,url] of puzzleBackdropAssets)this.load.image(key,url);if(this.kind==='survival'){this.load.spritesheet('survivor-walk','/game-art/survival-teal-scout.webp',{frameWidth:543,frameHeight:724});this.load.spritesheet('zombie-walk','/game-art/zombie-walk.png',{frameWidth:543,frameHeight:724});SURVIVAL_WAVES.slice(1).forEach(stage=>this.load.image(stage.art,'/game-art/'+stage.art));}if(this.kind==='treasure'){this.load.spritesheet('treasure-explorer','/game-art/treasure-explorer.png',{frameWidth:543,frameHeight:724});this.load.spritesheet('treasure-gold-coin','/game-art/treasure-gold-coins.png',{frameWidth:543,frameHeight:724});}}
  create(){this.map=this.add.image(this.worldWidth/2,this.worldHeight/2,'map').setDisplaySize(this.worldWidth,this.worldHeight).setDepth(-20);this.g=this.add.graphics();if(this.kind==='survival'){this.anims.create({key:'survivor-walking',frames:this.anims.generateFrameNumbers('survivor-walk',{start:0,end:3}),frameRate:8,repeat:-1});this.createSurvivalZombieAnimations();this.lifeIcons=this.add.graphics().setScrollFactor(0).setDepth(1000);if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)this.survivalRain=this.add.graphics().setDepth(-19);}this.hudPlate=this.add.graphics().setDepth(990);this.hud=this.add.text(18*this.uiScale,13*this.uiScale,'',{fontFamily:'monospace',fontSize:(14*this.uiScale)+'px',fontStyle:'bold',color:'#ffffff'}).setDepth(991);this.helpPlate=this.add.graphics().setDepth(990);this.help=this.add.text(this.worldWidth/2,this.worldHeight-14*this.uiScale,'',{fontFamily:'monospace',fontSize:((this.kind==='racing'?9:12)*this.uiScale)+'px',color:'#f3f2e8'}).setOrigin(.5,1).setDepth(991);this.pauseText=this.add.text(this.worldWidth/2,this.worldHeight/2,'PAUSED',{fontFamily:'monospace',fontSize:(42*this.uiScale)+'px',fontStyle:'bold',color:'#ffffff',stroke:'#14202b',strokeThickness:7*this.uiScale,backgroundColor:'#10131ccc',padding:{x:20*this.uiScale,y:12*this.uiScale}}).setOrigin(.5).setDepth(992).setVisible(false);this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');if(this.kind==='survival'){this.shootKey=this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);this.rapidFireKey=this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);}this.input.on('pointerdown',p=>this.action(p));this.raceBanner=this.add.text(this.worldWidth/2,this.worldHeight/2-40,'',{fontFamily:'monospace',fontSize:(64*this.uiScale)+'px',fontStyle:'bold',color:'#fff4c9',stroke:'#211a15',strokeThickness:8,shadow:{color:'#000000',blur:18,fill:true}}).setOrigin(.5).setDepth(993).setVisible(false);if(this.kind==='defense')this.defenseRoadArt=this.add.graphics().setDepth(-18);this.restart();}
  makePath(coords){return new Phaser.Curves.Spline(coords.map(([x,y])=>new Phaser.Math.Vector2(x,y)));}
  setupTreasureAnimation(){if(this.kind==='treasure'){if(!this.anims.exists('treasure-walking'))this.anims.create({key:'treasure-walking',frames:this.anims.generateFrameNumbers('treasure-explorer',{start:0,end:3}),frameRate:8,repeat:-1});if(!this.anims.exists('treasure-coin-shimmer'))this.anims.create({key:'treasure-coin-shimmer',frames:this.anims.generateFrameNumbers('treasure-gold-coin',{start:0,end:3}),frameRate:7,repeat:-1});}}
  spawnTreasureCoins(){this.treasureCoins?.forEach(coin=>coin.destroy());this.treasureCoins=[];for(const cell of this.treasureMap.relics){const x=205+(cell%10)*39+19.5,y=118+Math.floor(cell/10)*39+19.5,coin=this.add.sprite(x,y,'treasure-gold-coin',0).setOrigin(.5).setScale(.08).setDepth(y+2);coin.relicCell=cell;coin.play('treasure-coin-shimmer');this.treasureCoins.push(coin);}}
  setupTreasureCannons(){this.treasureCannons=this.treasureMap.cannons.map(cannon=>({...cannon,nextShotAt:this.clock+cannon.phase}));this.treasureProjectiles=[];}
  hitTreasurePlayer(message){const result=resolveTreasureFireContact(this.treasureLives,this.treasureDamageGrace,'active');if(!result.hit)return false;this.treasureLives=this.hp=result.lives;this.treasureDamageGrace=result.graceSeconds;this.tweens.killTweensOf(this.treasureHero);this.player={x:0,y:0};this.treasureHero.setPosition(205+19.5,118+19.5);this.treasureMessage=message+' - '+this.treasureLives+' hearts left';this.treasureMessageTime=1.6;if(result.gameOver)this.finish(false,{levelFailed:true,failureMessage:'You lost your last heart.'});return true;}
    restart(){this.score=0;this.level=1;this.hp=this.kind==='survival'?SURVIVAL_STARTING_LIVES:5;this.coins=120;this.wood=40;this.clock=0;this.spawn=0;this.entities=[];this.towers=[];this.shots=[];this.particles=[];this.found.clear();this.selected=-1;this.moves=puzzleLevelConfig(1).moves;this.levelScore=0;this.swapAnimation=null;this.matchEffects=[];this.running=true;this.won=false;this.paused=this.startPaused;this.player={x:this.kind==='survival'?WIDTH*.33:WIDTH/2,y:this.kind==='survival'?HEIGHT*.57:HEIGHT/2};this.tiles=Array.from({length:64},()=>Phaser.Math.Between(0,GEM.length-1));this.lastShot=0;this.shotCooldown=0;this.collideTimer=0;this.damageGrace=0;this.touchButtons={up:false,down:false,left:false,right:false,fire:false};
    if (this.kind === 'racing') {
      this.lap = 0;
      this.raceTime = 0;
      this.raceArt = this.add.graphics().setDepth(-19);
      this.raceCars = [
        { lane: -24, speed: 112, sprite: this.makeCar(0xe5534c) },
        { lane: 24, speed: 121, sprite: this.makeCar(0x3984ff) },
        { lane: 0, speed: 129, sprite: this.makeCar(0xffc544) },
      ];
      this.loadRaceTrack();
    }
    if (this.kind === 'treasure') {
      this.setupTreasureAnimation();
      if (!this.treasureFx) this.treasureFx = this.add.graphics().setDepth(500);
      this.treasureLives = 3;
      this.treasureDamageGrace = 0;
      this.treasureHero?.destroy();
      this.treasureHero = this.add.sprite(0, 0, 'treasure-explorer', 0).setOrigin(.5, .82).setScale(.052).setDepth(6);
      this.loadTreasureTemple();
    }
    if(this.kind==='defense'){
      this.help.setVisible(false);
      this.helpPlate.setVisible(false);
      createDefenseRobotTextures(this.textures);
      this.loadDefenseWave();
    }
    if(this.kind==='puzzle')this.loadPuzzleLevel();
    if(this.kind==='survival'){this.entities=[];this.pickups=[];this.player={x:WIDTH*.33,y:HEIGHT*.57};this.prepareSurvivalWave();this.heroSprite?.destroy();this.heroSprite=this.add.sprite(this.player.x,this.player.y,'survivor-walk',1).setOrigin(.5,.88).setScale(.12).setDepth(this.player.y+5);this.heroSprite.anims.play('survivor-walking');this.drawSurvivalHearts();this.enableSurvivalScout();}
    this.report(true);}
  makeCar(color,livery=0){const body=this.add.graphics();body.fillStyle(0x111721,.55).fillEllipse(0,9,48,23);body.fillStyle(0x13171c,1).fillRoundedRect(-16,-13,10,9,3).fillRoundedRect(7,-13,10,9,3).fillRoundedRect(-16,6,10,9,3).fillRoundedRect(7,6,10,9,3);body.fillStyle(0x111721,1).fillRoundedRect(-22,-15,44,30,8);body.fillStyle(color,1).fillRoundedRect(-20,-16,40,28,8);body.fillStyle(Phaser.Display.Color.IntegerToColor(color).lighten(24).color,1).fillTriangle(20,-8,28,0,20,8);body.fillStyle(0x233246,1).fillRoundedRect(-7,-11,16,22,5);body.fillStyle(0x9de7ed,.85).fillRoundedRect(2,-9,5,18,3);body.fillStyle(0xfbf4d7,1).fillRect(14,-10,4,4).fillRect(14,8,4,4);body.fillStyle(0xff4352,.9).fillRect(-20,-10,3,5).fillRect(-20,7,3,5);body.fillStyle(0xffffff,.78).fillRect(-2,-15,5,27);if(livery){body.fillStyle(0x1d2938,1).fillRoundedRect(3,-10,12,20,3);body.fillStyle(0xf5f3e9,1).fillRect(livery===3?3:6,-9,livery+1,18);if(livery>=2)body.fillRect(12,-9,2,18);body.fillStyle(0x161e2e,1).fillRect(-26,-13,4,23);}return this.add.container(0,0,[body]).setDepth(5);}
  report(force=false){
    if(!this.running)return;
    const defensePauseChanged = this.kind === 'defense' && this.paused !== this.lastDefensePaused;
    if(force||defensePauseChanged||this.level!==this.lastReportedLevel||this.clock-this.lastReport>.35){
      this.lastReport=this.clock;
      this.lastReportedLevel=this.level;
      if (this.kind === 'defense') {
        this.lastDefensePaused = this.paused;
        const tower = this.selectedDefenseTower;
        this.onDefenseView?.({
          icons: this.defenseIcons,
          selectedType: this.selectedDefenseType,
          selectedTower: tower ? { type: tower.type, level: tower.level } : null,
          coins: this.coins,
          paused: this.paused,
          message: this.defenseMessageTime > 0 ? this.defenseMessage : 'Build beside the road. Select a placed tower to upgrade it.',
        });
      }
      this.notify?.({score:Math.floor(this.score),level:this.level,hp:this.hp,coins:this.coins,wood:this.wood,wave:this.wave||1,moves:this.moves,paused:this.paused,over:false});
    }
  }
  clearControls(){
    this.input?.keyboard?.resetKeys();
    this.touchButtons={up:false,down:false,left:false,right:false,fire:false};
  }
  update(_,elapsed){
    if(!this.running)return;
    const dt=Math.min(elapsed/1000,.05);
    const survival=this.kind==='survival';
    const treasure=this.kind==='treasure';
    const plateColor=0x171629;
    const helpWidth=(survival ? 437 : treasure ? 390 : 510)*this.uiScale;
    this.hud.setText(this.hudLabel());
    this.hudPlate.clear().fillStyle(plateColor,.88)
      .fillRoundedRect(10*this.uiScale,8*this.uiScale,Math.min(620*this.uiScale,this.hud.width+22*this.uiScale),30*this.uiScale,7*this.uiScale);
    this.helpPlate.clear().fillStyle(plateColor,.88)
      .fillRoundedRect((this.worldWidth-helpWidth)/2,this.worldHeight-37*this.uiScale,helpWidth,28*this.uiScale,7*this.uiScale);
    this.pauseText.setVisible(this.paused);
    if(this.paused){this.report();return;}
    this.g.clear();
    this.clock+=dt;
    if(this.kind==='racing')this.updateRacing(dt);
    if (survival) {
      // Keep firing on real time, with limited catch-up after a long frame.
      const weaponDt = Math.min((this.game.loop.rawDelta ?? elapsed) / 1000, .25);
      this.drawSurvivalRain();
      this.updateSurvival(dt, weaponDt);
    }
    if(this.kind==='puzzle'){this.updatePuzzleAnimations(dt);this.drawPuzzle();}
    if(treasure)this.updateTreasure(dt);
    if(this.kind==='defense')this.updateDefenseEnhanced(dt);
    this.report();
  }
  treasureHudLabel(){return `TEMPLE ${this.level}  |  COINS ${this.found.size}/${this.relics.size}  |  KEY ${this.hasKey?'FOUND':'MISSING'}  |  HEARTS ${this.treasureLives}/3`;}
  hudLabel(){
    switch(this.kind){
      case 'racing':
        return `${this.raceTrack.name.toUpperCase()}  |  LAP ${Math.min(this.lap + 1, this.raceTrack.laps)}/${this.raceTrack.laps}  |  GATES ${this.nextCheckpoint}/${RACE_CHECKPOINTS.length}  |  TIME ${Math.ceil(this.raceTimeLimit - this.raceTime)}s  |  LIVES ${this.hp}`;
      case 'survival':
        return `WAVE ${this.level}  |  ZOMBIES LEFT ${this.waveRemaining+this.entities.length}  |  ${this.survivalStage.type.toUpperCase()}`;
      case 'puzzle':
        return `L${this.level}  |  ${this.levelScore}/${this.puzzleConfig.goal} PTS  |  ${this.puzzleMatches}/${this.puzzleConfig.minimumMatches} MATCH  |  ${this.puzzlePowerMatches}/${this.puzzleConfig.minimumPowerMatches} POWER  |  ${this.moves} MOVES`;
      case 'treasure':
        return this.treasureHudLabel();
      case 'defense':
        return `WAVE ${this.level}  |  ENEMIES ${this.waveRemaining + this.entities.length}  |  GATE ${this.hp}`;
    }
  }
  loadRaceTrack() {
    this.raceTrack = RACE_TRACKS[this.level - 1];
    this.car?.destroy();
    this.car = this.makeCar(this.raceTrack.livery, this.level);
    this.hp = 5;
    this.lap = 0;
    this.raceTime = 0;
    this.racePath = this.makePath(this.raceTrack.points);
    this.raceLength = this.racePath.getLength();
    this.raceTimeLimit = this.raceLength * this.raceTrack.laps / 60;
    this.raceSamples = this.racePath.getSpacedPoints(640);
    this.map.setVisible(this.level === 1);
    paintRacingTrack(this.raceArt, this.level, this.racePath, this.raceSamples, this.worldWidth, this.worldHeight, RACE_CHECKPOINTS);

    this.prevTrackT = .02;
    this.nextCheckpoint = 0;
    this.velocity = 0;
    this.countdownAt = this.clock + 3;
    this.collisionGraceUntil = this.countdownAt + 7;
    this.collideTimer = 0;
    const start = this.racePath.getPointAt(this.prevTrackT);
    const tangent = this.racePath.getTangentAt(this.prevTrackT);
    this.carX = start.x;
    this.carY = start.y;
    this.heading = Math.atan2(tangent.y, tangent.x);
    this.car.setPosition(this.carX, this.carY).setRotation(this.heading);

    this.raceCars.forEach((rival, index) => {
      rival.progress = -.075 + index * .024;
      this.positionRaceRival(rival);
    });
    this.raceBanner.setText('3').setVisible(true);
    this.help.setText(`Finish ${this.raceTrack.laps} laps. ${this.raceTrack.qualifyingPlace === 1 ? 'Win the race' : 'Place in the top ' + this.raceTrack.qualifyingPlace} to qualify.`);
    this.saveLevelOpening();
  }

  setCampaignEnvironment() {
    this.environment = campaignEnvironment(this.kind, this.level);
    const texture = this.environment.alternate && this.textures.exists('alternate-map') ? 'alternate-map' : 'map';
    this.map.setTexture(texture).setDisplaySize(WIDTH, HEIGHT);
    this.environmentArt ??= this.add.graphics().setDepth(-19);
    paintCampaignEnvironment(this.environmentArt, WIDTH, HEIGHT, this.level, this.environment);
  }

  saveLevelOpening() {
    this.levelOpening = {
      level: this.level,
      score: this.score,
      hp: this.hp,
      coins: this.coins,
      towers: this.kind === 'defense' ? this.towers.map(tower => ({ ...tower })) : [],
    };
  }

  retryLevel() {
    if (this.running || !this.levelOpening || !this.levelFailed) return;
    const { level, score, hp, coins, towers } = this.levelOpening;
    Object.assign(this, { level, score, hp, coins, particles: [], running: true, won: false, levelFailed: false, paused: false });
    this.clearControls();
    switch (this.kind) {
      case 'racing': this.loadRaceTrack(); break;
      case 'puzzle': this.loadPuzzleLevel(); break;
      case 'treasure': this.loadTreasureTemple(); break;
      case 'defense':
        this.towers = towers.map(tower => ({ ...tower }));
        this.loadDefenseWave();
        break;
    }
    this.report(true);
  }

  positionRaceRival(rival) {
    const t = ((rival.progress % 1) + 1) % 1;
    const point = this.racePath.getPointAt(t);
    const tangent = this.racePath.getTangentAt(t);
    rival.sprite.setPosition(point.x - tangent.y * rival.lane, point.y + tangent.x * rival.lane)
      .setRotation(Math.atan2(tangent.y, tangent.x));
  }

  nearestRacePoint(x, y) {
    let bestIndex = 0, bestDistance = Infinity;
    this.raceSamples.forEach((point, index) => {
      const distance = (x - point.x) ** 2 + (y - point.y) ** 2;
      if (distance < bestDistance) {
        bestIndex = index;
        bestDistance = distance;
      }
    });
    return { distance: Math.sqrt(bestDistance), t: bestIndex / (this.raceSamples.length - 1), point: this.raceSamples[bestIndex] };
  }

  updateRacing(dt) {
    if (this.clock < this.countdownAt) {
      this.raceBanner.setText(String(Math.ceil(this.countdownAt - this.clock))).setVisible(true);
      return;
    }
    this.raceBanner.setText('GO!').setVisible(this.clock < this.countdownAt + .55);
    this.raceTime += dt;
    if (this.raceTime >= this.raceTimeLimit) {
      this.finish(false, { levelFailed: true, failureMessage: 'Time expired. Finish the track before the race clock runs out.' });
      return;
    }

    const { LEFT, RIGHT, UP, DOWN, A, D, W, S } = this.keys;
    const touch = this.touchButtons;
    const steering = Number(RIGHT.isDown || D.isDown || touch.right) - Number(LEFT.isDown || A.isDown || touch.left);
    const throttle = Number(UP.isDown || W.isDown || touch.up) - Number(DOWN.isDown || S.isDown || touch.down);
    const moved = stepRacingCar({ x: this.carX, y: this.carY, heading: this.heading, velocity: this.velocity }, steering, throttle, dt);
    this.carX = moved.x;
    this.carY = moved.y;
    this.heading = moved.heading;
    this.velocity = moved.velocity;
    const road = this.nearestRacePoint(this.carX, this.carY);

    if (road.distance > 48) this.velocity *= Math.max(0, 1 - dt * 4);
    if (road.distance > 78) {
      this.carX = road.point.x;
      this.carY = road.point.y;
      const tangent = this.racePath.getTangentAt(road.t);
      this.heading = Math.atan2(tangent.y, tangent.x);
      this.velocity = Math.min(this.velocity, 28);
    }
    const checkpoint = road.distance <= 48
      ? advanceRaceCheckpoints(this.lap, this.nextCheckpoint, this.prevTrackT, road.t, this.velocity)
      : null;
    this.prevTrackT = road.t;
    this.score += this.velocity * dt * .12;
    this.car.setPosition(this.carX, this.carY).setRotation(this.heading);
    if (checkpoint) {
      this.nextCheckpoint = checkpoint.nextCheckpoint;
      if (checkpoint.lapCompleted) {
        this.lap = checkpoint.lap;
        const result = racingAttemptResult(this.raceTrack, this.lap, this.raceCars.map(rival => rival.progress));
        if (!result) return;
        if (!result.qualified) {
          this.finish(false, { levelFailed: true, place: result.place, raceTime: this.raceTime,
            failureMessage: `Finish in the top ${this.raceTrack.qualifyingPlace} to qualify.` });
          return;
        }
        this.score += 500;
        if (this.level < RACE_TRACKS.length) {
          this.level++;
          this.loadRaceTrack();
          this.report(true);
          return;
        }

        this.finish(true, { place: result.place, raceTime: this.raceTime });
        return;
      }
    }

    const difficulty = 1 + (this.level - 1) * .08;
    for (const rival of this.raceCars) {
      rival.progress += dt * rival.speed * difficulty / this.raceLength;
      this.positionRaceRival(rival);
      if (this.clock > this.collisionGraceUntil && this.collideTimer <= 0 &&
        Phaser.Math.Distance.Between(rival.sprite.x, rival.sprite.y, this.carX, this.carY) < 23) {
        this.hp--;
        this.velocity *= .42;
        this.collideTimer = 1.25;
        this.particles.push({ x: this.carX, y: this.carY, life: .3, color: 0xffd566 });
        if (this.hp <= 0) {
          this.finish(false, { levelFailed: true, failureMessage: 'Your car took too much damage.' });
          return;
        }
      }
    }
    this.collideTimer = Math.max(0, this.collideTimer - dt);
    this.drawParticles(dt);
  }

  drawSurvivalRain(){
    if(!this.survivalRain)return;
    const rain=this.survivalRain.clear();
    if (this.level !== 1) return;
    for(let index=0;index<36;index++){
      const speed=105+index%5*18;
      const x=(index*193+WIDTH-this.clock*speed*.32%WIDTH)%WIDTH;
      const y=(index*131+this.clock*speed)%HEIGHT;
      rain.lineStyle(1,0xa4d7dc,index%3===0 ? .27 : .15).lineBetween(x,y,x-3,y+8+index%4);
    }
  }
  drawSurvivalHearts(){if(!this.lifeIcons)return;this.lifeIcons.clear();for(let i=0;i<SURVIVAL_STARTING_LIVES;i++){const x=WIDTH-94+i*28,y=24;this.lifeIcons.fillStyle(i<this.hp?0xff5b68:0x54545d,1).fillCircle(x-5,y-2,6).fillCircle(x+5,y-2,6).fillTriangle(x-11,y,x+11,y,x,y+14);}}

  drawParticles(dt){this.particles=this.particles.filter(p=>{p.life-=dt;this.g.fillStyle(p.color,Math.max(0,p.life*4)).fillCircle(p.x+Phaser.Math.Between(-1,1),p.y+Phaser.Math.Between(-1,1),3+p.life*10);return p.life>0;});}
  async enableSurvivalScout() {
    let disposed = false;
    const useSprite = () => {
      this.scout3D?.destroy();
      this.scout3D = null;
      this.heroSprite?.setVisible(true);
      this.entities.forEach(zombie => zombie.sprite?.setVisible(true));
    };
    this.events.once('shutdown', () => {
      disposed = true;
      useSprite();
    });
    try {
      const { createSurvivalScout } = await import('./survivalScout3D.js');
      if (disposed) return;
      this.scout3D = createSurvivalScout(this.game.canvas, WIDTH, HEIGHT, useSprite);
      if (this.scout3D) {
        this.heroSprite.setVisible(false);
        this.entities.forEach(zombie => zombie.sprite.setVisible(false));
        this.syncSurvivalScout(false, 0);
      }
    } catch {
      useSprite();
    }
  }

  syncSurvivalScout(moving, dt) {
    this.scout3D?.update({
      x: this.heroSprite.x,
      y: this.heroSprite.y,
      left: this.heroSprite.flipX,
      alpha: this.heroSprite.alpha,
      moving,
      enemies: this.entities,
      clock: this.clock,
      stage: this.survivalStage,
    }, dt);
  }

  createSurvivalZombieAnimations() {
    for (const stage of SURVIVAL_WAVES) {
      this.paintSurvivalZombieSheet('survival-' + stage.type.toLowerCase(), stage.hue);
    }
  }

  paintSurvivalZombieSheet(key, hue) {
    const frameWidth = 136, frameHeight = 181;
    const exists = this.textures.exists(key);
    const sheet = exists ? this.textures.get(key).getSourceImage() : document.createElement('canvas');
    sheet.width = frameWidth * 4;
    sheet.height = frameHeight;
    const context = sheet.getContext('2d');
    context.filter = `hue-rotate(${hue}deg)`;
    context.drawImage(this.textures.get('zombie-walk').getSourceImage(), 0, 0, sheet.width, sheet.height);
    if (exists) return;
    this.textures.addSpriteSheet(key, sheet, { frameWidth, frameHeight });
    this.anims.create({ key: key + '-walking', frames: this.anims.generateFrameNumbers(key, { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
  }

  loadSurvivalArena(stage) {
    const original = stage.art === SURVIVAL_WAVES[0].art ? 'map' : stage.art;
    if (!stage.variant) {
      this.map.setTexture(original).setDisplaySize(WIDTH, HEIGHT);
      return;
    }
    if (this.renderedSurvivalSector !== stage.variant) {
      // Keep one backdrop and one animated sprite sheet for all generated waves.
      this.survivalSectorTexture ??= this.textures.createCanvas('survival-sector', WIDTH, HEIGHT);
      const { context } = this.survivalSectorTexture;
      paintSurvivalSector(context, this.textures.get(original).getSourceImage(), WIDTH, HEIGHT, stage.variant, stage.hue);
      this.survivalSectorTexture.refresh();
      this.paintSurvivalZombieSheet('survival-elite', stage.hue);
      this.renderedSurvivalSector = stage.variant;
    }
    this.map.setTexture('survival-sector').setDisplaySize(WIDTH, HEIGHT);
  }

  prepareSurvivalWave() {
    this.survivalCheckpoint = { level: this.level, score: this.score, hp: this.hp, player: { ...this.player } };
    this.resetSurvivalAttempt();
  }

  resetSurvivalAttempt() {
    const { level, score, hp, player, stage, waveRemaining, spawn } = survivalWaveAttempt(this.survivalCheckpoint);
    this.level = this.wave = level;
    this.score = score;
    this.hp = hp;
    this.player = player;
    this.survivalStage = stage;
    this.loadSurvivalArena(stage);
    this.waveRemaining = waveRemaining;
    this.spawn = spawn;
    this.survivalKills = 0;
    this.entities.forEach(zombie => zombie.sprite.destroy());
    this.entities = [];
    this.shots = [];
    this.pickups = [];
    this.particles = [];
    this.shotCooldown = 0;
    this.survivalAim = 0;
    this.damageGrace = 0;
    this.clearControls();
    this.shootKey.reset();
    this.rapidFireKey.reset();
    this.g.clear();
    this.survivalRain?.clear();
    this.help.setText(stage.arena + '  |  WASD / arrows  |  Space / F / RAPID FIRE');
  }

  retrySurvivalWave() {
    if (this.kind !== 'survival' || this.hp > 0 || this.running || !this.survivalCheckpoint) return;
    this.resetSurvivalAttempt();
    this.heroSprite.anims.stop();
    this.heroSprite.setFrame(1).setAlpha(1).setPosition(this.player.x, this.player.y).setDepth(this.player.y + 6);
    this.syncSurvivalScout(false, 0);
    this.drawSurvivalHearts();
    this.paused = false;
    this.running = true;
    this.report(true);
  }

  spawnSurvivalZombie() {
    const stage = this.survivalStage;
    const index = stage.count - this.waveRemaining;
    const { x, y } = survivalSpawnPoint(index, this.level, this.player, WIDTH, HEIGHT);
    const texture = stage.variant ? 'survival-elite' : 'survival-' + stage.type.toLowerCase();
    const sprite = this.add.sprite(x, y, texture, 0).setOrigin(.5, .84)
      .setDisplaySize(543 * stage.scale, 724 * stage.scale).setDepth(y + 5).setVisible(!this.scout3D);
    sprite.anims.play(texture + '-walking');
    sprite.anims.timeScale = stage.speed / 39;
    this.entities.push({ x, y, hp: stage.hp, type: stage.type, born: this.clock, sprite });
    this.waveRemaining--;
    this.spawn = stage.interval;
  }

  moveSurvivalZombies(dt) {
    const stage = this.survivalStage;
    for (const zombie of this.entities) {
      const dx = this.player.x - zombie.x, dy = this.player.y - zombie.y;
      const { steering, speedBonus } = survivalPursuit(stage.behavior ?? zombie.type, Math.hypot(dx, dy), this.clock - zombie.born);
      const angle = Math.atan2(dy, dx) + steering;
      const distance = (stage.speed + speedBonus) * dt;
      zombie.x += Math.cos(angle) * distance;
      zombie.y += Math.sin(angle) * distance;
      const contact = resolveSurvivalContact(this.hp, this.damageGrace, Math.hypot(this.player.x - zombie.x, this.player.y - zombie.y) < 26);
      if (contact.destroyZombie) {
        zombie.hp = 0;
        this.hp = contact.lives;
        this.damageGrace = contact.graceSeconds;
        this.particles.push({ x: zombie.x, y: zombie.y, life: .45, color: stage.accent });
        if (contact.gameOver) break;
      }
      zombie.sprite.setPosition(zombie.x, zombie.y).setFlipX(dx < 0).setDepth(zombie.y + 5);
      this.g.fillStyle(stage.accent, .32).fillEllipse(zombie.x, zombie.y + 1, stage.scale * 345, 9);
      if (stage.hp >= 4) {
        const width = stage.scale * 325;
        this.g.fillStyle(0x151a24, .94).fillRect(zombie.x - width / 2, zombie.y - stage.scale * 530, width, 3);
        this.g.fillStyle(stage.accent).fillRect(zombie.x - width / 2, zombie.y - stage.scale * 530, width * zombie.hp / stage.hp, 3);
      }
    }
  }

  updateSurvivalWeapon(dt) {
    const rapidFire = this.rapidFireKey.isDown || this.touchButtons.fire;
    const weapon = stepSurvivalWeapon(this.shotCooldown, dt, this.shootKey.isDown || rapidFire,
      rapidFire ? SURVIVAL_RAPID_SHOT_INTERVAL : undefined);
    this.shotCooldown = weapon.cooldown;
    const existingShots = this.shots.length;
    if (weapon.shotTimes.length) {
      let target = null;
      let nearestDistance = Infinity;
      for (const zombie of this.entities) {
        const distance = Math.hypot(zombie.x - this.player.x, zombie.y - this.player.y);
        if (zombie.hp > 0 && distance < nearestDistance) {
          target = zombie;
          nearestDistance = distance;
        }
      }
      if (target) this.survivalAim = Math.atan2(target.y - this.player.y, target.x - this.player.x);
      this.scout3D?.fire();
      const dx = Math.cos(this.survivalAim), dy = Math.sin(this.survivalAim);
      weapon.shotTimes.forEach(() => {
        this.shots.push({ x: this.player.x, y: this.player.y, vx: dx * 540, vy: dy * 540, life: 1.8 });
      });
      this.g.fillStyle(0xffe4a5, .68).fillCircle(this.player.x + dx * 13, this.player.y + dy * 13, 7);
    }
    this.shots = this.shots.filter((shot, index) => {
      const travelTime = index < existingShots ? dt : dt - weapon.shotTimes[index - existingShots];
      const from = { x: shot.x, y: shot.y };
      shot.x += shot.vx * travelTime;
      shot.y += shot.vy * travelTime;
      shot.life -= travelTime;
      this.g.fillStyle(0xfff3a6, .26).fillCircle(shot.x, shot.y, 7);
      this.g.fillStyle(0xffdf71).fillCircle(shot.x, shot.y, 3);
      const zombie = this.entities.find(enemy => enemy.hp > 0 && survivalShotHits(from, shot, enemy, 12));
      if (zombie) {
        zombie.hp--;
        this.particles.push({ x: zombie.x, y: zombie.y, life: .18, color: 0xffd978 });
        if (zombie.hp === 0) {
          this.score += 12;
          this.survivalKills++;
          if (this.survivalKills % 7 === 0) this.pickups.push({ x: zombie.x, y: zombie.y });
        }
        return false;
      }
      return shot.life > 0 && shot.x > 0 && shot.x < WIDTH && shot.y > 0 && shot.y < HEIGHT;
    });
  }

  collectSurvivalHearts() {
    this.pickups = this.pickups.filter(pickup => {
      this.g.fillStyle(0x173522, .72).fillCircle(pickup.x, pickup.y, 11);
      this.g.fillStyle(0x8ee08c).fillRect(pickup.x - 2, pickup.y - 7, 4, 14).fillRect(pickup.x - 7, pickup.y - 2, 14, 4);
      if (Math.hypot(pickup.x - this.player.x, pickup.y - this.player.y) >= 20) return true;
      this.hp = Math.min(SURVIVAL_STARTING_LIVES, this.hp + 1);
      this.score += 25;
      this.beep();
      return false;
    });
  }

  updateSurvival(dt, weaponDt) {
    const { RIGHT, LEFT, DOWN, UP, D, A, S, W } = this.keys;
    const touch = this.touchButtons;
    const dx = Number(RIGHT.isDown || D.isDown || touch.right) - Number(LEFT.isDown || A.isDown || touch.left);
    const dy = Number(DOWN.isDown || S.isDown || touch.down) - Number(UP.isDown || W.isDown || touch.up);
    if (dx || dy) this.survivalAim = Math.atan2(dy, dx);
    this.player.x = Phaser.Math.Clamp(this.player.x + dx * 190 * dt, 15, WIDTH - 15);
    this.player.y = Phaser.Math.Clamp(this.player.y + dy * 190 * dt, 48, HEIGHT - 22);
    this.damageGrace = Math.max(0, this.damageGrace - dt);
    this.spawn -= dt;
    if (this.waveRemaining > 0 && this.spawn <= 0 && this.entities.length < SURVIVAL_ACTIVE_LIMIT) this.spawnSurvivalZombie();
    this.moveSurvivalZombies(dt);
    if (this.hp > 0) {
      this.score += dt * 2;
      this.updateSurvivalWeapon(weaponDt);
      this.collectSurvivalHearts();
    }
    this.entities = this.entities.filter(zombie => {
      if (zombie.hp > 0) return true;
      zombie.sprite.destroy();
      return false;
    });
    if ((dx || dy) && !this.heroSprite.anims.isPlaying) this.heroSprite.anims.play('survivor-walking');
    if (!dx && !dy && this.heroSprite.anims.isPlaying) this.heroSprite.anims.stop();
    if (dx) this.heroSprite.setFlipX(dx < 0);
    this.heroSprite.setPosition(this.player.x, this.player.y).setDepth(this.player.y + 6)
      .setAlpha(this.damageGrace > 0 && Math.floor(this.clock * 12) % 2 === 0 ? .4 : 1);
    this.syncSurvivalScout(Boolean(dx || dy), dt);
    this.drawSurvivalHearts();
    this.drawParticles(dt);
    if (this.hp <= 0) {
      this.finish(false, { survivalFailed: true });
    } else if (this.waveRemaining === 0 && this.entities.length === 0) {
      this.level++;
      this.hp = Math.min(SURVIVAL_STARTING_LIVES, this.hp + 1);
      this.prepareSurvivalWave();
      this.drawSurvivalHearts();
    }
  }
  gem(x, y, index) {
    const color = this.gemColors[index];
    const light = Phaser.Display.Color.IntegerToColor(color).lighten(30).color;
    const dark = Phaser.Display.Color.IntegerToColor(color).darken(33).color;
    const sides = [4, 8, 6, 5, 3][index];
    const vertices = Array.from({ length: sides }, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / sides;
      return { x: x + Math.cos(angle) * 15, y: y + Math.sin(angle) * 16 };
    });
    this.g.fillStyle(0x111827, .65).fillEllipse(x, y + 13, 31, 9);
    this.g.fillStyle(dark, 1).fillPoints(vertices, true);
    for (let i = 0; i < sides; i++) {
      const a = vertices[i], b = vertices[(i + 1) % sides];
      this.g.fillStyle(i < 2 ? light : i % 2 ? color : dark, 1).fillTriangle(a.x, a.y, b.x, b.y, x - 2, y + 1);
    }
    this.g.lineStyle(1, light, .9).strokePoints(vertices, true);
    this.g.fillStyle(0xffffff, .78).fillCircle(x - 2, y + 1, 1.6);
  }
  drawPuzzle(){const s=40,x0=240,y0=55,moving=new Set(this.swapAnimation?[this.swapAnimation.i,this.swapAnimation.j]:[]);for(let i=0;i<64;i++){const x=x0+i%8*s,y=y0+Math.floor(i/8)*s;this.g.fillStyle(this.environment.shade,.79).fillRoundedRect(x,y,s-3,s-3,6);if(i===this.selected){this.g.lineStyle(3,0xe4fffd,1).strokeRoundedRect(x+1,y+1,s-5,s-5,7);this.g.fillStyle(0x63f0dd,.14).fillRoundedRect(x,y,s-3,s-3,6);}this.g.fillStyle(0x101b25,.5).fillEllipse(x+19,y+31,23,7);if(!moving.has(i))this.gem(x+18,y+18,this.tiles[i]);}if(this.swapAnimation){const t=easePuzzleSwap(this.swapAnimation.elapsed/this.swapAnimation.duration);for(const tile of this.swapAnimation.tiles){const fromX=x0+(tile.from%8)*s+s/2,fromY=y0+Math.floor(tile.from/8)*s+s/2,toX=x0+(tile.to%8)*s+s/2,toY=y0+Math.floor(tile.to/8)*s+s/2;this.gem(Phaser.Math.Linear(fromX,toX,t),Phaser.Math.Linear(fromY,toY,t),tile.value);}}for(const effect of this.matchEffects){const t=Math.min(1,effect.elapsed/effect.duration),x=x0+(effect.index%8)*s+s/2,y=y0+Math.floor(effect.index/8)*s+s/2,alpha=1-t,radius=11+t*17,color=this.gemColors[effect.value],light=Phaser.Display.Color.IntegerToColor(color).lighten(45).color;this.g.fillStyle(color,.3*alpha).fillCircle(x,y,radius);this.g.lineStyle(2.5,light,alpha).strokeCircle(x,y,radius);for(let n=0;n<4;n++){const a=this.clock*4+n*Math.PI/2,dist=radius+4;this.g.fillStyle(light,alpha).fillCircle(x+Math.cos(a)*dist,y+Math.sin(a)*dist,2.5*alpha);}}this.help.setText('Power Match: clear 4+ gems in one swap or start a cascade');}
  resolveMatches(){return findMatches(this.tiles,8);}
  loadPuzzleLevel() {
    this.environment = puzzleTheme(this.level);
    this.map.setTexture(this.environment.texture).setDisplaySize(WIDTH, HEIGHT);
    this.environmentArt ??= this.add.graphics().setDepth(-19);
    paintPuzzleBackdrop(this.environmentArt, this.environment);
    this.puzzleRandom = puzzleRandomForLevel(this.level);
    this.puzzleConfig = puzzleLevelConfig(this.level);
    this.puzzleMatches = 0;
    this.puzzlePowerMatches = 0;
    this.levelScore = 0;
    this.moves = this.puzzleConfig.moves;
    this.swapAnimation = null;
    this.matchEffects = [];
    this.selected = -1;
    this.tiles = createPuzzleBoard(this.puzzleRandom);
    this.gemColors = GEM.map((_, index) => mixCampaignColors(GEM[(index + this.level - 1) % GEM.length], this.environment.accent, .12 + (this.level % 7) * .024));
    this.saveLevelOpening();
  }
  puzzleCellAt(x,y){const col=Math.floor((x-240)/40),row=Math.floor((y-55)/40);return col>=0&&col<8&&row>=0&&row<8?row*8+col:-1;}
  updatePuzzleAnimations(dt){if(this.swapAnimation){this.swapAnimation.elapsed+=dt;if(this.swapAnimation.elapsed>=this.swapAnimation.duration){const swap=this.swapAnimation;this.swapAnimation=null;if(swap.valid)this.resolvePuzzleCascade(swap.matches);else [this.tiles[swap.i],this.tiles[swap.j]]=[this.tiles[swap.j],this.tiles[swap.i]];}}this.matchEffects=this.matchEffects.filter(effect=>{effect.elapsed+=dt;return effect.elapsed<effect.duration;});}
  swapPuzzle(from,to){if(this.swapAnimation||!arePuzzleNeighbors(from,to))return;const firstValue=this.tiles[from],secondValue=this.tiles[to];[this.tiles[to],this.tiles[from]]=[this.tiles[from],this.tiles[to]];const matches=this.resolveMatches(),valid=matches.size>0;if(valid)this.moves--;this.swapAnimation={i:from,j:to,elapsed:0,duration:.16,valid,matches,tiles:valid?[{from,to,value:firstValue},{from:to,to:from,value:secondValue}]:[{from:to,to:from,value:firstValue},{from,to,value:secondValue}]};}
  resolvePuzzleCascade(matches) {
    this.puzzleMatches++;
    let powerMatch = matches.size >= 4;
    for (let cascade = 1; matches.size && cascade <= 12; cascade++) {
      if (cascade > 1) powerMatch = true;
      for (const index of matches) this.matchEffects.push({ index, value: this.tiles[index], elapsed: 0, duration: .38 });
      const gained = matches.size * 10 * cascade + (cascade === 1 ? 15 : 0);
      this.score += gained;
      this.levelScore += gained;
      for (let col = 0; col < 8; col++) {
        const keep = [];
        for (let row = 7; row >= 0; row--) {
          const index = row * 8 + col;
          if (!matches.has(index)) keep.push(this.tiles[index]);
        }
        while (keep.length < 8) keep.push(this.puzzleRandom(5));
        for (let row = 7; row >= 0; row--) this.tiles[row * 8 + col] = keep[7 - row];
      }
      matches = this.resolveMatches();
    }
    if (powerMatch) {
      this.puzzlePowerMatches++;
      this.score += 20;
      this.levelScore += 20;
    }
    const result = puzzleAttemptResult(this.puzzleConfig, this.levelScore, this.puzzleMatches, this.puzzlePowerMatches, this.moves);
    if (result === 'cleared') {
      this.score += 100;
      this.beep();
      this.level++;
      this.loadPuzzleLevel();
      this.report(true);
    } else if (result === 'failed') {
      this.finish(false, { levelFailed: true, failureMessage: 'You ran out of moves before reaching all three targets.' });
    } else if (matches.size || !hasValidMove(this.tiles)) {
      this.tiles = createPuzzleBoard(this.puzzleRandom);
    }
  }
  loadTreasureTemple() {
    this.setCampaignEnvironment();
    this.treasureMap = createTreasureLevel(this.level);
    this.treasureTempleStarted = this.clock;
    this.player = { x: this.treasureMap.start % 10, y: Math.floor(this.treasureMap.start / 10) };
    this.relics = new Set(this.treasureMap.relics);
    this.found.clear();
    this.hasKey = false;
    this.treasureLives = 3;
    this.hp = 3;
    this.treasureDamageGrace = 0;
    this.moveTimer = 0;
    this.treasureWalkUntil = 0;
    this.tweens.killTweensOf(this.treasureHero);
    this.treasureHero.anims.stop();
    this.treasureHero.setFrame(0).setPosition(205 + (this.player.x + .5) * 39, 118 + (this.player.y + .5) * 39 + 7);
    this.spawnTreasureCoins();
    this.setupTreasureCannons();
    this.treasureMessage = `${this.environment.name} | Find ${this.relics.size} coins and the key`;
    this.treasureMessageTime = 2;
    this.saveLevelOpening();
  }
  loadDefenseWave() {
    this.wave = this.level;
    this.defenseConfig = defenseWaveConfig(this.level);
    for (const enemy of this.entities) enemy.sprite?.destroy();
    this.entities = [];
    this.shots = [];
    this.waveRemaining = this.defenseConfig.count;
    this.spawn = 1.5;
    this.selectedDefenseType = 'dart';
    this.selectedDefenseTower = null;
    this.setCampaignEnvironment();
    this.defenseMessage = `${this.environment.name} | ${this.waveRemaining} enemies approaching`;
    this.defenseMessageTime = 3;
    this.defenseRoadArt.clear();
    paintDefenseRoad(this.defenseRoadArt);
    this.defenseIcons = this.createDefenseIcons();
    this.saveLevelOpening();
  }

  updateTreasure(dt){
    this.treasureFx.clear();
    this.moveTimer=(this.moveTimer||0)-dt;
    if(this.moveTimer<=0){const dx=(this.keys.RIGHT.isDown||this.keys.D.isDown?1:0)-(this.keys.LEFT.isDown||this.keys.A.isDown?1:0)+(this.touchButtons.right?1:0)-(this.touchButtons.left?1:0),dy=(this.keys.DOWN.isDown||this.keys.S.isDown?1:0)-(this.keys.UP.isDown||this.keys.W.isDown?1:0)+(this.touchButtons.down?1:0)-(this.touchButtons.up?1:0);if(dx||dy){this.moveTimer=.14;this.move(dx,dy);}}
    if (this.paused || !this.running) return;
    this.treasureMessageTime=Math.max(0,this.treasureMessageTime-dt);this.treasureDamageGrace=Math.max(0,this.treasureDamageGrace-dt);if(this.clock>this.treasureWalkUntil&&this.treasureHero.anims.isPlaying)this.treasureHero.anims.stop();
    const x0=205,y0=118,size=39,last=this.treasureMap.exit,open=treasureGateStatus(this.relics,this.found,this.hasKey).open;
    this.g.fillStyle(0x101f1c,.24).fillRoundedRect(x0-3,y0-3,size*10+6,size*7+6,8);
    this.g.lineStyle(1,0x81c7ae,.46).strokeRoundedRect(x0-3,y0-3,size*10+6,size*7+6,8);
    for(let i=0;i<70;i++){const x=x0+(i%10)*size,y=y0+Math.floor(i/10)*size;this.g.fillStyle((Math.floor(i/10)+i%10)%2?0x201a14:0x37251a,.13).fillRoundedRect(x+2,y+2,size-4,size-4,6);this.g.lineStyle(1,0xffdf9b,.1).strokeRoundedRect(x+2,y+2,size-4,size-4,6);}
    for(const cell of this.treasureMap.walls){const x=x0+(cell%10)*size,y=y0+Math.floor(cell/10)*size;this.g.fillStyle(0x111b1a,.64).fillRoundedRect(x+3,y+7,size-5,size-4,7);this.g.fillStyle(this.environment.shade,1).fillRoundedRect(x+2,y+2,size-6,size-9,7);this.g.fillStyle(this.environment.light,.74).fillRoundedRect(x+6,y+4,size-17,5,3);this.g.fillStyle(0x354437,.95).fillCircle(x+size-13,y+size-12,4);}
    this.updateTreasureCannons(dt,x0,y0,size);
    for(const fire of this.treasureMap.fires){const x=x0+(fire.cell%10)*size+size/2,y=y0+Math.floor(fire.cell/10)*size+size/2,state=treasureFireState(this.clock - this.treasureTempleStarted,fire.phase),flicker=.75+.25*Math.sin(this.clock*18+fire.phase);this.g.fillStyle(0x281411,.74).fillEllipse(x,y+8,29,13);this.g.lineStyle(2,state==='active'?0xff582b:state==='warning'?0xffb33b:0x66524a,state==='safe'?.55:.9).strokeRoundedRect(x-13,y-14,26,27,7);if(state!=='safe'){const alpha=state==='active'?.95:.48*flicker;this.g.fillStyle(0xff4827,.2*flicker).fillCircle(x,y,17);this.g.fillStyle(0xb92819,alpha).fillTriangle(x-10,y+9,x,y-15-flicker*4,x+10,y+9);this.g.fillStyle(0xff7b24,alpha).fillTriangle(x-7,y+8,x+1,y-10-flicker*5,x+8,y+8);this.g.fillStyle(0xffdb69,alpha).fillTriangle(x-3,y+7,x+1,y-3-flicker*4,x+4,y+7);}else{this.g.fillStyle(0xffa33b,.2).fillCircle(x,y+3,3);}}
    const exitX=x0+(last%10)*size+size/2,exitY=y0+Math.floor(last/10)*size+size/2,pulse=.65+.25*Math.sin(this.clock*4);
    const gateColor=open ? 0x82ffcc : 0xd4b3ff;
    this.g.fillStyle(gateColor,.19).fillCircle(exitX,exitY,18+pulse*3);
    this.g.lineStyle(2,gateColor,1).strokePoints([
      {x:exitX,y:exitY-16},{x:exitX+15,y:exitY},{x:exitX,y:exitY+16},{x:exitX-15,y:exitY},
    ],true);
    this.g.fillStyle(open ? 0x267c64 : 0x50366d,1).fillRoundedRect(exitX-9,exitY-8,18,16,4);
    if(open){
      this.g.lineStyle(2,gateColor,1).lineBetween(exitX-4,exitY,exitX+4,exitY)
        .lineBetween(exitX+4,exitY,exitX,exitY-4).lineBetween(exitX+4,exitY,exitX,exitY+4);
    }else{
      this.g.lineStyle(1,gateColor,1).strokeRoundedRect(exitX-4,exitY-5,8,7,3);
      this.g.fillStyle(gateColor,1).fillRoundedRect(exitX-5,exitY-1,10,6,2);
    }
    for(const i of this.relics){if(this.found.has(i))continue;const x=x0+(i%10)*size+size/2,y=y0+Math.floor(i/10)*size+size/2,twinkle=.75+.25*Math.sin(this.clock*5+i);this.g.fillStyle(0xffd562,.25*twinkle).fillCircle(x,y,16);}
    for(const coin of this.treasureCoins)coin.setVisible(!this.found.has(coin.relicCell));
    if(!this.hasKey){const i=this.treasureMap.key,x=x0+(i%10)*size+size/2,y=y0+Math.floor(i/10)*size+size/2;this.g.fillStyle(0xffd85b,.22).fillCircle(x,y,14);this.g.lineStyle(4,0xffd15c,1).strokeCircle(x-3,y-4,5);this.g.lineStyle(3,0xffd15c,1).lineBetween(x+1,y,x+9,y+8).lineBetween(x+6,y+5,x+9,y+2);}
    const px=x0+this.player.x*size+size/2,py=y0+this.player.y*size+size/2;this.treasureHero.setDepth(py+10).setAlpha(this.treasureDamageGrace>0&&Math.floor(this.clock*12)%2===0?.5:1);this.g.fillStyle(0x111b1a,.55).fillEllipse(px,py+13,25,8);this.drawExplorerScarf();
    if(this.treasureMessageTime>0){this.help.setText(this.treasureMessage);}else this.help.setText(open ? 'Gate open! Step onto the green arrow to finish.' : 'Collect all ' + this.relics.size + ' coins and the key to open the gate.');
  }
  updateTreasureCannons(dt,x0,y0,size){
    const left=x0-26,right=x0+10*size+26;
    for(const cannon of this.treasureCannons){
      const cy=y0+cannon.row*size+size/2,cx=cannon.side==='left'?left:right,dir=cannon.side==='left'?1:-1,timeToFire=cannon.nextShotAt-this.clock,muzzleX=cx+dir*14;
      this.treasureFx.fillStyle(0x15140f,.58).fillEllipse(cx,cy+15,50,12);
      this.treasureFx.fillStyle(0x51341f,1).fillRoundedRect(cx-19,cy+2,38,8,4);this.treasureFx.fillStyle(0xb9783b,1).fillRoundedRect(cx-15,cy+3,30,4,2);
      for(const wheelX of [cx-12,cx+12]){this.treasureFx.fillStyle(0x24211d,1).fillCircle(wheelX,cy+11,8);this.treasureFx.lineStyle(2,0xe0aa54,1).strokeCircle(wheelX,cy+11,6);this.treasureFx.fillStyle(0x9b6533,1).fillCircle(wheelX,cy+11,2.5);for(let spoke=0;spoke<4;spoke++){const angle=spoke*Math.PI/2;this.treasureFx.lineStyle(1.5,0xd39a4d,.95).lineBetween(wheelX+Math.cos(angle)*3,cy+11+Math.sin(angle)*3,wheelX+Math.cos(angle)*6,cy+11+Math.sin(angle)*6);}}
      const barrelX=cannon.side==='left'?cx-6:cx-25;this.treasureFx.fillStyle(0x282824,1).fillRoundedRect(barrelX,cy-10,31,15,5);this.treasureFx.fillStyle(0x62635b,1).fillRoundedRect(barrelX+3,cy-9,24,9,4);this.treasureFx.fillStyle(0xaaa38b,1).fillRoundedRect(cannon.side==='left'?cx+20:cx-25,cy-11,5,17,2);this.treasureFx.fillStyle(0x24231f,1).fillCircle(cannon.side==='left'?cx+25:cx-25,cy-2,4);this.treasureFx.fillStyle(0xc39b55,1).fillCircle(cx,cy-13,3);
      if(timeToFire<=.72&&timeToFire>0){this.treasureFx.lineStyle(2,0xffbc56,.12+.14*Math.sin(this.clock*20));this.treasureFx.lineBetween(muzzleX,cy,cannon.side==='left'?right-4:left+4,cy);this.treasureFx.fillStyle(0xffa33b,.45+.35*Math.sin(this.clock*24)).fillCircle(muzzleX,cy,5);}
      if(this.clock>=cannon.nextShotAt){this.treasureProjectiles.push({x:muzzleX,y:cy,row:cannon.row,dir,side:cannon.side});cannon.nextShotAt+=cannon.interval;}
    }
    const playerX=x0+this.player.x*size+size/2,playerY=y0+this.player.y*size+size/2;
    this.treasureProjectiles=this.treasureProjectiles.filter(shot=>{
      shot.x+=shot.dir*this.treasureMap.projectileSpeed*dt;
      const column=Math.floor((shot.x-x0)/size),wall=column>=0&&column<10&&this.treasureMap.walls.includes(shot.row*10+column);
      if(wall||shot.x<left-10||shot.x>right+10)return false;
      if(Math.abs(shot.x-playerX)<15&&Math.abs(shot.y-playerY)<15){if(this.hitTreasurePlayer('Fireball hit! Back to the entrance'))return false;}
      const tailX=shot.x-shot.dir*12;this.treasureFx.lineStyle(7,0xff542e,.25).lineBetween(tailX,shot.y,shot.x,shot.y);this.treasureFx.fillStyle(0xff4b24,.26).fillCircle(shot.x,shot.y,13);this.treasureFx.fillStyle(0xe84320,1).fillCircle(shot.x,shot.y,8);this.treasureFx.fillStyle(0xffd06b,1).fillCircle(shot.x-shot.dir*2,shot.y-2,4);return true;
    });
  }
  drawExplorerScarf() {
    const { x, y, flipX, alpha } = this.treasureHero;
    const direction = flipX ? 1 : -1;
    const tail = x + direction * (10 + this.level % 4);
    const flicker = Math.sin(this.clock * 9) * 1.6;
    this.treasureFx.fillStyle(this.environment.accent, alpha)
      .fillTriangle(x - 4, y - 15, x + 4, y - 13, tail, y - 16 + flicker);
    this.treasureFx.fillStyle(this.environment.light, alpha).fillCircle(x, y - 14, 2);
  }

  move(dx,dy){
    if(this.kind!=='treasure'||!this.running||this.paused)return;
    const previous={...this.player},next=moveTreasurePlayer(this.player,dx,dy,this.treasureMap.walls);
    if(next.x===previous.x&&next.y===previous.y)return;
    const targetCell=next.y*10+next.x,fire=this.treasureMap.fires.find(hazard=>hazard.cell===targetCell),fireState=fire&&treasureFireState(this.clock - this.treasureTempleStarted,fire.phase);
    if(fireState==='active'&&this.hitTreasurePlayer('Caught in temple fire! Back to the entrance'))return;
    if(fireState==='warning'&&this.treasureMessageTime<=0){this.treasureMessage='The fire is sputtering! Dodge away';this.treasureMessageTime=.8;}
    this.player=next;this.treasureHero.setFlipX((dx||0)<0);this.treasureWalkUntil=this.clock+.18;if(!this.treasureHero.anims.isPlaying)this.treasureHero.anims.play('treasure-walking');
    const x0=205,y0=118,size=39,index=next.y*10+next.x;
    this.tweens.add({targets:this.treasureHero,x:x0+next.x*size+size/2,y:y0+next.y*size+size/2+7,duration:115,ease:'Sine.Out'});
    const collectedCoin = this.relics.has(index) && !this.found.has(index);
    const collectedKey = index === this.treasureMap.key && !this.hasKey;
    if (collectedCoin) {
      this.found.add(index);
      this.score += 25;
      this.beep();
      this.treasureMessage = 'Coin collected (' + this.found.size + '/' + this.relics.size + ')';
      this.treasureMessageTime = 1.1;
    }
    if (collectedKey) {
      this.hasKey = true;
      this.score += 50;
      this.beep();
      this.treasureMessage = 'Golden key collected';
      this.treasureMessageTime = 1.1;
    }

    const gate = treasureGateStatus(this.relics, this.found, this.hasKey);
    if (gate.open && (collectedCoin || collectedKey)) {
      this.treasureMessage = 'Gate open! Step onto the green arrow to finish.';
      this.treasureMessageTime = 2;
    }
    if (index !== this.treasureMap.exit) return;
    if (!gate.open) {
      const missing = [];
      if (gate.coinsLeft) missing.push(gate.coinsLeft + (gate.coinsLeft === 1 ? ' coin' : ' coins'));
      if (gate.needsKey) missing.push('the golden key');
      this.treasureMessage = 'Gate locked: find ' + missing.join(' and ');
      this.treasureMessageTime = 1.8;
      return;
    }

    this.score += 100;
    this.beep();
    this.level++;
    this.loadTreasureTemple();
    this.report(true);
  }
  createDefenseIcons() {
    const preview = this.make.graphics({ add: false });
    const icons = {};
    for (const type of Object.keys(DEFENSE_TOWER_TYPES)) {
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 96;
      preview.clear();
      drawDefenseTower(preview, 48, 57, type, 0, 1.55, this.environment.accent);
      preview.generateTexture(canvas, canvas.width, canvas.height);
      icons[type] = canvas.toDataURL();
    }
    preview.destroy();
    return icons;
  }

  pickDefenseTower(type) {
    if (!this.running || this.paused) return;
    this.selectedDefenseType = type;
    this.selectedDefenseTower = null;
    this.defenseMessage = DEFENSE_TOWER_TYPES[type].label + ' ready. Choose a clear spot beside the road.';
    this.defenseMessageTime = 2;
    this.report(true);
  }

  upgradeDefenseTower() {
    const tower = this.selectedDefenseTower;
    if (!this.running || this.paused || !canUpgradeDefenseTower(tower, this.coins)) return;
    this.coins -= defenseUpgradeCost(tower.level);
    tower.level++;
    this.score += 20;
    this.defenseMessage = DEFENSE_TOWER_TYPES[tower.type].label + ' upgraded to level ' + tower.level;
    this.defenseMessageTime = 2;
    this.beep();
    this.report(true);
  }

  defenseAction(x,y){
    const selected=this.towers.find(tower=>Phaser.Math.Distance.Between(x,y,tower.x,tower.y)<20);
    if(selected){this.selectedDefenseTower=selected;this.defenseMessage=DEFENSE_TOWER_TYPES[selected.type].label+' tower selected';this.defenseMessageTime=1.5;this.report(true);return;}
    if(y<145||y>350){
      this.defenseMessage='Build on the grass beside the road';
      this.defenseMessageTime=1.2;
      this.report(true);
      return;
    }
    const type=this.selectedDefenseType,config=DEFENSE_TOWER_TYPES[type];
    if(canPlaceDefenseTower(x,y,this.coins,this.towers,blocksDefenseTower,WIDTH,HEIGHT,config.cost)){this.coins-=config.cost;const tower={x,y,type,level:1,cooldown:.15,color:config.color};this.towers.push(tower);this.selectedDefenseTower=tower;this.score+=5;this.defenseMessage=config.label+' tower placed';this.defenseMessageTime=1.2;this.beep();}
    else{this.defenseMessage=this.coins<config.cost?'Not enough coins for '+config.label:'That spot is too close to the road or another tower';this.defenseMessageTime=1.2;}
    this.report(true);
  }
  updateDefenseEnhanced(dt){
    if (this.waveRemaining > 0) {
      this.spawn -= dt;
      if (this.spawn <= 0) {
        const config = this.defenseConfig;
        const boss = this.wave % 4 === 0 && this.waveRemaining === 1;
        const runner = !boss && this.wave >= 2 && this.waveRemaining % 3 === 0;
        const armored = !boss && !runner && this.wave >= 3 && this.waveRemaining % 2 === 0;
        const maxHp = boss ? config.championHealth : config.health + (armored ? 2 : 0);
        const variant = boss ? 'boss' : runner ? 'runner' : armored ? 'armored' : 'grunt';
        const { texture, height } = defenseRobotVariants[variant];
        let sprite;
        if (this.textures.exists(texture)) {
          sprite = this.add.image(-100, -100, texture).setDepth(1).setOrigin(.5, .87);
          sprite.setScale(height / sprite.height);
        }
        this.entities.push({
          t: 0, hp: maxHp, maxHp,
          speed: config.speed * (boss ? .68 : runner ? 1.48 : 1),
          variant, sprite,
          reward: boss ? 36 : 12,
        });
        this.waveRemaining--;
        this.spawn = config.interval;
      }
    }
    for (const enemy of this.entities) {
      const slowed = enemy.slowUntil > this.clock;
      const { x, y } = advanceDefenseEnemy(enemy, dt, slowed);
      drawDefenseEnemy(this.g, x, y - 11, enemy, slowed, this.environment.accent, this.clock);
      if (enemy.t >= 1 && !enemy.leaked) {
        enemy.leaked = true;
        enemy.hp = 0;
        this.hp--;
        if (this.hp <= 0) {
          this.finish(false, { levelFailed: true, failureMessage: 'The enemy broke through the gate.' });
          return;
        }
      }
    }
    this.towers.forEach(t=>{const stats=defenseTowerStats(t.type,t.level),color=stats.color,selected=this.selectedDefenseTower===t;if(selected){this.g.lineStyle(2,color,.4).strokeCircle(t.x,t.y,stats.range);this.g.lineStyle(2,0xffffff,.9).strokeCircle(t.x,t.y,20);}drawDefenseTower(this.g,t.x,t.y,t.type,t.level,1,this.environment.accent);
      t.cooldown-=dt;if(t.cooldown<=0){const candidates=this.entities.filter(e=>e.hp>0&&Phaser.Math.Distance.Between(t.x,t.y,e.x,e.y)<stats.range);if(candidates.length){const target=candidates.sort((a,b)=>{if(t.type==='mortar'){const countA=this.entities.filter(e=>e.hp>0&&Phaser.Math.Distance.Between(a.x,a.y,e.x,e.y)<stats.splash).length,countB=this.entities.filter(e=>e.hp>0&&Phaser.Math.Distance.Between(b.x,b.y,e.x,e.y)<stats.splash).length;if(countA!==countB)return countB-countA;}return b.t-a.t;})[0];this.shots.push({x:t.x,y:t.y-8,target,speed:stats.projectileSpeed,color,damage:stats.damage,splash:stats.splash,slowDuration:stats.slowDuration});t.cooldown=stats.cooldown;}}});
    this.shots=this.shots.filter(b=>{if(!this.entities.includes(b.target)||b.target.hp<=0)return false;const dx=b.target.x-b.x,dy=b.target.y-b.y,d=Math.hypot(dx,dy)||1,step=b.speed*dt;if(d<=step+8){const targets=b.splash?this.entities.filter(e=>e.hp>0&&Phaser.Math.Distance.Between(e.x,e.y,b.target.x,b.target.y)<=b.splash):[b.target];for(const target of targets){target.hp-=b.damage;if(b.slowDuration)target.slowUntil=Math.max(target.slowUntil||0,this.clock+b.slowDuration);this.score+=5;this.particles.push({x:target.x,y:target.y,life:.2,color:b.color});}return false;}b.x+=dx/d*step;b.y+=dy/d*step;this.g.fillStyle(b.color,.28).fillCircle(b.x,b.y,10);this.g.fillStyle(Phaser.Display.Color.IntegerToColor(b.color).lighten(30).color,1).fillCircle(b.x,b.y,4);return true;});
    this.drawParticles(dt);
    this.entities = this.entities.filter(enemy => {
      if (enemy.hp > 0) return true;
      enemy.sprite?.destroy();
      if (!enemy.leaked && !enemy.rewarded) {
        this.coins += enemy.reward || 12;
        this.score += 10;
        enemy.rewarded = true;
      }
      return false;
    });
    if (this.waveRemaining === 0 && this.entities.length === 0) {
      this.score += 50;
      this.level++;
      this.hp = Math.min(5, this.hp + 1);
      this.loadDefenseWave();
      this.report(true);
      return;
    }
    this.defenseMessageTime = Math.max(0, this.defenseMessageTime - dt);
  }
  action(pointer){if(!this.running||this.paused)return;const x=pointer.x,y=pointer.y;if(this.kind==="puzzle"){const index=this.puzzleCellAt(x,y);if(index<0||this.swapAnimation)return;if(this.selected<0){this.selected=index;return;}if(index===this.selected){this.selected=-1;return;}if(arePuzzleNeighbors(this.selected,index)){const from=this.selected;this.selected=-1;this.swapPuzzle(from,index);}else this.selected=index;return;}

    if(this.kind==='defense')this.defenseAction(x,y);}
  setTouchButton(label,active){if(this.touchButtons)this.touchButtons[label]=active;}
  toggleSound(){this.soundEnabled=!this.soundEnabled;return this.soundEnabled;}
  beep(){if(!this.soundEnabled)return;try{const c=this.sound.context,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=520;g.gain.setValueAtTime(.03,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.1);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.1);}catch{}}
  snapshot(){if(this.kind==='racing')return{lap:this.lap,carX:this.carX,carY:this.carY,heading:this.heading,velocity:this.velocity,hp:this.hp};if(this.kind==='survival')return{wave:this.wave,waveRemaining:this.waveRemaining,player:this.player,hp:this.hp,entities:this.entities.map(({x,y,hp})=>({x,y,hp}))};if(this.kind==='puzzle')return{tiles:this.tiles,level:this.level,levelScore:this.levelScore,moves:this.moves};if(this.kind==='treasure')return{player:this.player,level:this.level,relics:[...this.relics],found:[...this.found]};return{wave:this.wave,waveRemaining:this.waveRemaining,coins:this.coins,hp:this.hp,towers:this.towers.map(({x,y,color})=>({x,y,color}))};}
  finish(won=false,details={}){if(!this.running)return;this.running=false;this.won=won;this.levelFailed=Boolean(details.levelFailed);this.notify?.({score:this.score,level:this.level,hp:this.hp,over:true,won,...details,state:this.snapshot()});}
}
export default function ArcadeGame({kind,onStats,onReady}){
  const mount=useRef(null),scene=useRef(null),stats=useRef(onStats),ready=useRef(onReady);
  const [kingdomView,setKingdomView]=useState(null);
  const [defenseView,setDefenseView]=useState(null);
  stats.current=onStats;
  ready.current=onReady;

  useEffect(()=>{
    const parent=mount.current;
    let disposed=false;
    let game;

    // Strict Mode can clean up this effect before the game has had a chance to boot.
    queueMicrotask(()=>{
      if(disposed)return;
      const notify=data=>{
        if(!disposed)stats.current?.(data);
      };
      const activeScene=kind==='kingdom'
        ?new KingdomScene(notify,(state,paused)=>{
          if(!disposed)setKingdomView({state,paused});
        })
        :new ArcadeScene(kind,notify);
      if (kind === 'defense') activeScene.onDefenseView = view => {
        if (!disposed) setDefenseView(view);
      };
      scene.current=activeScene;
      game=new Phaser.Game({
        type:Phaser.CANVAS,
        parent,
        width:activeScene.worldWidth,
        height:activeScene.worldHeight,
        backgroundColor:'#111721',
        scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
        fps:{target:40,forceSetTimeOut:true},
        scene:[activeScene],
        render:{antialias:true},
        input:{activePointers:2}
      });
      ready.current?.(activeScene);
    });

    return()=>{
      disposed=true;
      if(!game)return;
      scene.current=null;
      ready.current?.(null);
      game.destroy(true);
    };
  },[kind]);

  if(kind==='kingdom')return <KingdomGame mount={mount} scene={scene} view={kingdomView}/>;
  if (kind === 'defense') return <div className="phaser-shell defense-shell">
    <div ref={mount} className="phaser-mount" />
    {defenseView && <DefenseConsole view={defenseView} scene={scene.current} />}
  </div>;
  return <div className={"phaser-shell " + ((kind==="puzzle"||kind==="defense")?"no-touch-pad":"")}><div ref={mount} className="phaser-mount"/><div className="touch-pad">{[[0,-1,'up'],[-1,0,'left'],[0,1,'down'],[1,0,'right']].map(([x,y,label])=><button key={label} aria-label={label} onPointerDown={()=>{if(scene.current?.kind==='treasure')scene.current.move(x,y);scene.current?.setTouchButton(label,true)}} onPointerUp={()=>scene.current?.setTouchButton(label,false)} onPointerLeave={()=>scene.current?.setTouchButton(label,false)}>{label==='up'?'^':label==='down'?'v':label==='left'?'<':'>'}</button>)}{kind==='survival'&&<button className="touch-fire" aria-label="Rapid fire" onPointerDown={e=>{e.preventDefault();scene.current?.setTouchButton('fire',true)}} onPointerUp={()=>scene.current?.setTouchButton('fire',false)} onPointerLeave={()=>scene.current?.setTouchButton('fire',false)} onPointerCancel={()=>scene.current?.setTouchButton('fire',false)}>RAPID FIRE</button>}</div></div>
}
