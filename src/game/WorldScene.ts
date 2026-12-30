import Phaser from 'phaser';
import {
  ActiveEncounter,
  ChestConfig,
  CurriculumData,
  MonsterConfig,
  NpcConfig,
  PlayerSaveData,
  WeaponEffectId
} from '../types/game';
import { ensureHighResVectorTextures, syncGirlDollPhaserTextures } from './proceduralArt';
import {
  createDefaultBoyUpgrades,
  createDefaultGirlWardrobe,
  getBoyCombatMetrics,
  getWardrobeItem
} from '../data/progressionData';
import { soundManager } from '../services/audio';

export interface NearbyTarget {
  label: string;
  actionText: string;
  encounter: ActiveEncounter;
}

export interface WorldSceneCallbacks {
  onNearbyTargetChange: (target: NearbyTarget | null) => void;
  onTriggerEncounter: (encounter: ActiveEncounter) => void;
  onPositionSave: (x: number, y: number) => void;
  onPlayerDamaged: (amount: number) => void;
  onCollectCombatLoot: (crystals: number, gold: number, exp: number, label: string) => void;
}

interface EntitySpriteRef {
  tileX: number;
  tileY: number;
  sprite: Phaser.GameObjects.Image;
  shadow?: Phaser.GameObjects.Image;
  badge?: Phaser.GameObjects.Image;
  label?: Phaser.GameObjects.Text;
  getTarget: () => NearbyTarget | null;
}

interface RoamingEnemy {
  id: string;
  name: string;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  hpBg: Phaser.GameObjects.Rectangle;
  hpFill: Phaser.GameObjects.Rectangle;
  hp: number;
  maxHp: number;
  homeX: number;
  homeY: number;
  patrolAngle: number;
  attackCooldown: number;
  hitFlashTimer: number;
  rewardCrystals: number;
  rewardGold: number;
  rewardExp: number;
}

interface Projectile {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  damage: number;
  lifeMs: number;
  fromPlayer: boolean;
  effectId: WeaponEffectId;
  aoeRadius: number;
  trailAccum: number;
}

interface LootDrop {
  sprite: Phaser.GameObjects.Image;
  crystals: number;
  gold: number;
  exp: number;
  label: string;
  bobPhase: number;
}

const TILE_SIZE = 64;

export class WorldScene extends Phaser.Scene {
  private curriculum!: CurriculumData;
  private saveData!: PlayerSaveData;
  private activeMistakeIds: string[] = [];
  private callbacks!: WorldSceneCallbacks;

  private playerContainer!: Phaser.GameObjects.Container;
  private playerSprite!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Image;
  private playerShieldRing!: Phaser.GameObjects.Arc;
  private weaponSprite?: Phaser.GameObjects.Image;
  private targetRing!: Phaser.GameObjects.Arc;

  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys?: {
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    j: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
  };

  private joystickVec = { x: 0, y: 0 };
  private isSceneReady = false;
  private isPausedByModal = false;
  private isFireHeld = false;
  private fireCooldownMs = 0;
  private invulnTimerMs = 0;
  private walkAnimTimer = 0;
  private walkFrameIdx = 0;
  private facingAngle = 0;
  private facingLeft = false;
  private trailCooldownMs = 0;
  private stepSoundCooldown = 0;
  private lastSavedTile = { x: -1, y: -1 };
  private lastNearbyKey: string | null = null;
  private lastWardrobeHash = '';

  private entities: EntitySpriteRef[] = [];
  private reviewEntity: EntitySpriteRef | null = null;
  private ySortedProps: Phaser.GameObjects.Image[] = [];
  private roamingEnemies: RoamingEnemy[] = [];
  private projectiles: Projectile[] = [];
  private lootDrops: LootDrop[] = [];
  private enemyRespawnTimers: { homeX: number; homeY: number; delayMs: number }[] = [];

  public constructor() {
    super('WorldScene');
  }

  public initData(
    curriculum: CurriculumData,
    saveData: PlayerSaveData,
    activeMistakeIds: string[],
    callbacks: WorldSceneCallbacks
  ): void {
    this.curriculum = curriculum;
    this.saveData = saveData;
    this.activeMistakeIds = activeMistakeIds;
    this.callbacks = callbacks;
  }

  public preload(): void {
    const k = 'assets/kenney';

    this.load.spritesheet('rpg-dino', `${k}/rpg/RPGpack_dino_extruded.png`, {
      frameWidth: 128,
      frameHeight: 128,
      margin: 2,
      spacing: 4
    });
    this.load.spritesheet('rpg-star', `${k}/rpg/RPGpack_star_extruded.png`, {
      frameWidth: 128,
      frameHeight: 128,
      margin: 2,
      spacing: 4
    });

    // Props
    this.load.image('tree-dino-green', `${k}/rpg/tree_dino_green.png`);
    this.load.image('tree-dino-gold', `${k}/rpg/tree_dino_gold.png`);
    this.load.image('tree-dino-palm', `${k}/rpg/tree_dino_palm.png`);
    this.load.image('bush-dino', `${k}/rpg/bush_dino.png`);
    this.load.image('tree-star-blossom', `${k}/rpg/tree_star_blossom.png`);
    this.load.image('tree-star-jade', `${k}/rpg/tree_star_jade.png`);
    this.load.image('bush-star', `${k}/rpg/bush_star.png`);
    this.load.image('bridge-wood', `${k}/rpg/bridge_wood.png`);
    this.load.image('shadow-oval', `${k}/rpg/shadow_oval.png`);

    // Foliage tufts
    ['0052', '0055', '0060', '0070'].forEach((id, idx) => {
      this.load.image(`foliage-${idx}`, `${k}/foliage/sprite_${id}.png`);
    });

    // Toon characters (HD non-pixel)
    const malePoses = ['idle', 'walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7', 'attack0', 'cheer0'];
    malePoses.forEach((p) => this.load.image(`male-adv-${p}`, `${k}/chars/male_adv_${p}.png`));
    this.load.image('male-per-idle', `${k}/chars/male_per_idle.png`);
    this.load.image('female-adv-idle', `${k}/chars/female_adv_idle.png`);
    this.load.image('female-per-idle', `${k}/chars/female_per_idle.png`);
    this.load.image('robot-idle', `${k}/chars/robot_idle.png`);

    // Vector Emotes
    this.load.image('emote-dots', `${k}/emotes/emote_dots3.png`);
    this.load.image('emote-star', `${k}/emotes/emote_star.png`);
    this.load.image('emote-stars', `${k}/emotes/emote_stars.png`);
    this.load.image('emote-excl', `${k}/emotes/emote_exclamation.png`);
    this.load.image('emote-heart', `${k}/emotes/emote_heart.png`);

    // Particles
    ['flare_01', 'light_02', 'spark_03', 'star_06', 'magic_04', 'fire_01', 'muzzle_01', 'circle_05'].forEach(
      (p) => {
        this.load.image(`pt-${p}`, `${k}/particles/${p}.png`);
      }
    );
  }

  public create(): void {
    ensureHighResVectorTextures(this);

    const { map, worldId } = this.curriculum;
    const isBoy = worldId === 'playerA';
    const sheetKey = map.theme === 'dino-island' ? 'rpg-dino' : 'rpg-star';

    // Build smooth 2.5D auto-tiled world
    this.ySortedProps = [];
    this.buildAutoTiledTerrain(sheetKey, map.theme);
    this.spawnAmbientWorldParticles(isBoy);

    // Interactive entities
    this.entities = [];
    this.createNpcEntities();
    this.createChestEntities();
    this.createMonsterEntities();
    this.rebuildReviewMonster();

    // Target interaction glow ring
    this.targetRing = this.add.circle(0, 0, 28, isBoy ? 0x38bdf8 : 0xe879f9, 0.22);
    this.targetRing.setStrokeStyle(2.5, isBoy ? 0x7dd3fc : 0xfde047, 0.9);
    this.targetRing.setVisible(false);
    this.targetRing.setDepth(5);
    this.tweens.add({
      targets: this.targetRing,
      scaleX: 1.15,
      scaleY: 0.72,
      alpha: 0.75,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    this.targetRing.setScale(1, 0.62);

    // Player Hero Setup
    const spawn = this.saveData.lastPosition || map.spawn;
    const validSpawn = this.isWalkableTile(spawn.x, spawn.y) ? spawn : map.spawn;
    const startX = validSpawn.x * TILE_SIZE + TILE_SIZE / 2;
    const startY = validSpawn.y * TILE_SIZE + TILE_SIZE / 2;

    this.playerShadow = this.add.image(0, 22, 'shadow-oval').setDisplaySize(46, 18).setAlpha(0.5);
    this.playerShieldRing = this.add.circle(0, 18, 28, 0x38bdf8, 0.14);
    this.playerShieldRing.setStrokeStyle(2.5, 0x38bdf8, 0.75);
    this.playerShieldRing.setScale(1, 0.55);
    this.playerShieldRing.setVisible(false);

    this.playerContainer = this.add.container(startX, startY);
    this.playerContainer.setDepth(startY);

    if (isBoy) {
      this.playerSprite = this.add.image(0, -10, 'male-adv-idle').setDisplaySize(62, 82);
      const activeEffect = (this.saveData.boyUpgrades || createDefaultBoyUpgrades()).activeEffectId;
      this.weaponSprite = this.add.image(18, 4, `weapon-${activeEffect}`).setDisplaySize(40, 20);
      this.playerContainer.add([this.playerShadow, this.playerShieldRing, this.playerSprite, this.weaponSprite]);
      this.refreshBoyVisuals();
      this.spawnInitialRoamingDinos();
    } else {
      const wardrobe = this.saveData.girlWardrobe || createDefaultGirlWardrobe();
      this.lastWardrobeHash = JSON.stringify(wardrobe.equipped);
      this.playerSprite = this.add.image(0, -14, 'female-adv-idle').setDisplaySize(72, 88);
      this.playerContainer.add([this.playerShadow, this.playerSprite]);
      void syncGirlDollPhaserTextures(this, wardrobe).then(() => {
        if (this.playerSprite && this.textures.exists('girl-hero-idle')) {
          this.playerSprite.setTexture('girl-hero-idle').setDisplaySize(76, 94);
        }
      });
    }

    this.lastSavedTile = { x: validSpawn.x, y: validSpawn.y };

    // Camera with outer water margin so top/side entities never clip
    const worldW = map.width * TILE_SIZE;
    const worldH = map.height * TILE_SIZE;
    this.cameras.main.setBounds(-56, -56, worldW + 112, worldH + 112);
    this.cameras.main.startFollow(this.playerContainer, true, 0.14, 0.14);
    this.updateCameraZoom();

    this.scale.on('resize', () => this.updateCameraZoom());

    // Keyboard & Pointer controls
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keys = {
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        enter: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
        j: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J),
        f: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F)
      };
    }

    // Boy mode: click on map ground fires toward pointer!
    if (isBoy) {
      this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (this.isPausedByModal) return;
        if (currentlyOver && currentlyOver.length > 0) return;
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const angle = Phaser.Math.Angle.Between(
          this.playerContainer.x,
          this.playerContainer.y,
          worldPt.x,
          worldPt.y
        );
        this.facingAngle = angle;
        this.fireWeapon(angle);
      });
    }

    this.isSceneReady = true;
    this.syncSaveState(this.saveData, this.activeMistakeIds);
  }

  private buildAutoTiledTerrain(sheetKey: string, theme: 'dino-island' | 'star-academy'): void {
    const { layout, width, height } = this.curriculum.map;
    const isStar = theme === 'star-academy';

    const getTile = (r: number, c: number): number => {
      if (r < 0 || c < 0 || r >= height || c >= width) return 1;
      return layout[r]?.[c] ?? 0;
    };

    const isPathLike = (val: number) => val === 2 || val === 5;

    // Extended outer water tiles (-2..width+1, -2..height+1) so wide screens never show empty dark edges
    for (let row = -2; row < height + 2; row++) {
      for (let col = -2; col < width + 2; col++) {
        if (row >= 0 && row < height && col >= 0 && col < width) continue;
        const cx = col * TILE_SIZE + TILE_SIZE / 2;
        const cy = row * TILE_SIZE + TILE_SIZE / 2;
        const wFrame = 31;
        this.add.image(cx, cy, sheetKey, wFrame).setDisplaySize(TILE_SIZE + 1, TILE_SIZE + 1).setDepth(0);
      }
    }

    // Unified seamless rounded path graphics (rim pass + surface pass + stepping stones)
    const pathRimColor = isStar ? 0xb5a3cf : 0xa36e42;
    const pathMainColor = isStar ? 0xd9cfe7 : 0xc79563;
    const pathSpotColor = isStar ? 0xf3e8ff : 0xdeb887;
    const pathRimGfx = this.add.graphics().setDepth(1.1);
    const pathFillGfx = this.add.graphics().setDepth(1.2);
    const pathStoneGfx = this.add.graphics().setDepth(1.3);

    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        const val = getTile(row, col);
        const cx = col * TILE_SIZE + TILE_SIZE / 2;
        const cy = row * TILE_SIZE + TILE_SIZE / 2;
        const hash = (row * 37 + col * 17) % 10;

        // 1. Base meadow grass underneath everything (21/43/44 have 100% pure grass corners)
        const grassFrame = hash < 2 ? 43 : hash === 2 ? 44 : 21;
        this.add.image(cx, cy, sheetKey, grassFrame).setDisplaySize(TILE_SIZE + 1, TILE_SIZE + 1).setDepth(0);

        // 2. Water border with smooth outer & inner rounded corners
        if (val === 1) {
          const topW = getTile(row - 1, col) === 1;
          const botW = getTile(row + 1, col) === 1;
          const leftW = getTile(row, col - 1) === 1;
          const rightW = getTile(row, col + 1) === 1;

          let waterFrame = 31;
          if (!topW && !leftW) waterFrame = 10;
          else if (!topW && !rightW) waterFrame = 12;
          else if (!botW && !leftW) waterFrame = 50;
          else if (!botW && !rightW) waterFrame = 52;
          else if (!topW) waterFrame = 11;
          else if (!botW) waterFrame = 51;
          else if (!leftW) waterFrame = 30;
          else if (!rightW) waterFrame = 32;
          else if (getTile(row + 1, col + 1) !== 1) waterFrame = 13;
          else if (getTile(row + 1, col - 1) !== 1) waterFrame = 14;
          else if (getTile(row - 1, col + 1) !== 1) waterFrame = 33;
          else if (getTile(row - 1, col - 1) !== 1) waterFrame = 34;

          const waterImg = this.add
            .image(cx, cy, sheetKey, waterFrame)
            .setDisplaySize(TILE_SIZE + 1, TILE_SIZE + 1)
            .setDepth(1);

          if ((row + col) % 4 === 0) {
            this.tweens.add({
              targets: waterImg,
              alpha: 0.92,
              duration: 1400 + (col % 3) * 200,
              yoyo: true,
              repeat: -1
            });
          }
          continue;
        }

        // 3. Seamless organic path network
        if (val === 2) {
          const topP = isPathLike(getTile(row - 1, col));
          const botP = isPathLike(getTile(row + 1, col));
          const leftP = isPathLike(getTile(row, col - 1));
          const rightP = isPathLike(getTile(row, col + 1));

          const rRim = 25;
          const rFill = 21;
          pathRimGfx.fillStyle(pathRimColor, 1);
          pathRimGfx.fillCircle(cx, cy, rRim);
          if (topP) pathRimGfx.fillRect(cx - rRim, cy - TILE_SIZE / 2, rRim * 2, TILE_SIZE / 2);
          if (botP) pathRimGfx.fillRect(cx - rRim, cy, rRim * 2, TILE_SIZE / 2);
          if (leftP) pathRimGfx.fillRect(cx - TILE_SIZE / 2, cy - rRim, TILE_SIZE / 2, rRim * 2);
          if (rightP) pathRimGfx.fillRect(cx, cy - rRim, TILE_SIZE / 2, rRim * 2);

          pathFillGfx.fillStyle(pathMainColor, 1);
          pathFillGfx.fillCircle(cx, cy, rFill);
          if (topP) pathFillGfx.fillRect(cx - rFill, cy - TILE_SIZE / 2, rFill * 2, TILE_SIZE / 2);
          if (botP) pathFillGfx.fillRect(cx - rFill, cy, rFill * 2, TILE_SIZE / 2);
          if (leftP) pathFillGfx.fillRect(cx - TILE_SIZE / 2, cy - rFill, TILE_SIZE / 2, rFill * 2);
          if (rightP) pathFillGfx.fillRect(cx, cy - rFill, TILE_SIZE / 2, rFill * 2);

          pathStoneGfx.fillStyle(pathSpotColor, 0.42);
          pathStoneGfx.fillCircle(cx - 9 + (hash % 6), cy - 7 + (hash % 4), 4.5);
          pathStoneGfx.fillCircle(cx + 8 - (hash % 4), cy + 8, 3.5);
          continue;
        }

        // 4. Bridge / Stone Plaza
        if (val === 5) {
          if (isStar) {
            const plaza = this.add.graphics().setDepth(1.25);
            plaza.fillStyle(0xc4b5fd, 1);
            plaza.fillRoundedRect(cx - TILE_SIZE / 2 + 2, cy - TILE_SIZE / 2 + 2, TILE_SIZE - 4, TILE_SIZE - 4, 12);
            plaza.fillStyle(0xede9fe, 1);
            plaza.fillRoundedRect(cx - TILE_SIZE / 2 + 5, cy - TILE_SIZE / 2 + 5, TILE_SIZE - 10, TILE_SIZE - 10, 9);
            plaza.lineStyle(2, 0xf5d0fe, 0.9);
            plaza.strokeRoundedRect(cx - TILE_SIZE / 2 + 9, cy - TILE_SIZE / 2 + 9, TILE_SIZE - 18, TILE_SIZE - 18, 6);
            plaza.fillStyle(0xfde047, 0.65);
            plaza.fillCircle(cx, cy, 3);
          } else {
            this.add.image(cx, cy, sheetKey, 26).setDisplaySize(TILE_SIZE + 1, TILE_SIZE + 1).setDepth(1);
            this.add.image(cx, cy, 'bridge-wood').setDisplaySize(TILE_SIZE, TILE_SIZE).setDepth(2);
          }
          continue;
        }

        // 5. Lush 2.5D Trees (Y-sorted so player walks behind/in front cleanly)
        if (val === 3) {
          const treeKey = isStar
            ? hash % 2 === 0
              ? 'tree-star-blossom'
              : 'tree-star-jade'
            : hash % 3 === 0
              ? 'tree-dino-gold'
              : hash % 3 === 1
                ? 'tree-dino-palm'
                : 'tree-dino-green';

          this.add.image(cx, cy + 16, 'shadow-oval').setDisplaySize(54, 22).setAlpha(0.38).setDepth(2);
          const tree = this.add
            .image(cx, cy + 18, treeKey)
            .setOrigin(0.5, 0.88)
            .setDisplaySize(68, 128);
          tree.setDepth(cy + 14);
          this.ySortedProps.push(tree);
          continue;
        }

        // 6. Decorative Bushes / Crystals / Grass Tufts
        if (val === 4) {
          if (isStar) {
            const crystal = this.add
              .image(cx, cy + 2, 'star-flower-crystal')
              .setDisplaySize(44, 44)
              .setDepth(cy);
            this.tweens.add({
              targets: crystal,
              y: cy - 3,
              duration: 1300 + (col % 3) * 200,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut'
            });
          } else {
            this.add.image(cx, cy + 12, 'shadow-oval').setDisplaySize(38, 14).setAlpha(0.28).setDepth(1);
            this.add.image(cx, cy + 2, 'bush-dino').setDisplaySize(46, 46).setDepth(cy - 6);
          }
        } else if (hash >= 7) {
          // Scattered grass tufts for natural variety
          const tuft = this.add
            .image(cx + (hash - 8) * 6, cy + 8, `foliage-${hash % 4}`)
            .setDisplaySize(22, 22)
            .setTint(isStar ? 0xa7f3d0 : 0x4ade80)
            .setAlpha(0.65)
            .setDepth(2);
          void tuft;
        }
      }
    }
  }

  private spawnAmbientWorldParticles(isBoy: boolean): void {
    const worldW = this.curriculum.map.width * TILE_SIZE;
    const worldH = this.curriculum.map.height * TILE_SIZE;

    // Gentle floating fireflies / star motes
    this.add.particles(0, 0, isBoy ? 'pt-light_02' : 'pt-star_06', {
      x: { min: 64, max: worldW - 64 },
      y: { min: 64, max: worldH - 64 },
      scale: { start: 0.04, end: 0.09 },
      alpha: { start: 0, end: 0.55 },
      speedY: { min: -14, max: -4 },
      speedX: { min: -8, max: 8 },
      lifespan: 3400,
      frequency: 420,
      blendMode: 'ADD',
      tint: isBoy ? [0xfef08a, 0x7dd3fc] : [0xfde047, 0xe879f9, 0x7dd3fc]
    }).setDepth(2000);
  }

  private updateCameraZoom(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const minDim = Math.min(w, h);
    const baseZoom = minDim < 480 ? 0.96 : minDim < 820 ? 1.12 : 1.24;
    const worldW = this.curriculum.map.width * TILE_SIZE + 96;
    const fitZoom = w / worldW;
    this.cameras.main.setZoom(Math.max(baseZoom, Math.min(1.45, fitZoom)));
  }

  private mapNpcTexture(spriteKey: string): string {
    switch (spriteKey) {
      case 'npc-knight':
        return 'male-adv-idle';
      case 'npc-ranger':
        return 'male-per-idle';
      case 'npc-scholar':
        return 'female-adv-idle';
      case 'npc-fairy':
        return 'female-adv-idle';
      case 'npc-mage':
      case 'npc-elder':
      default:
        return 'female-per-idle';
    }
  }

  private createNpcEntities(): void {
    this.curriculum.npcs.forEach((npc: NpcConfig) => {
      const px = npc.position.x * TILE_SIZE + TILE_SIZE / 2;
      const py = npc.position.y * TILE_SIZE + TILE_SIZE / 2;

      const shadow = this.add.image(px, py + 22, 'shadow-oval').setDisplaySize(44, 16).setAlpha(0.42).setDepth(2);
      const sprite = this.add
        .image(px, py - 8, this.mapNpcTexture(npc.spriteKey))
        .setDisplaySize(60, 80)
        .setDepth(py)
        .setInteractive({ useHandCursor: true });

      if (npc.spriteKey === 'npc-mage') sprite.setTint(0xe9d5ff);
      else if (npc.spriteKey === 'npc-elder') sprite.setTint(0xfef9c3);
      else if (npc.spriteKey === 'npc-fairy') sprite.setTint(0xfbcfe8);

      this.tweens.add({
        targets: sprite,
        y: py - 12,
        duration: 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      const label = this.add
        .text(px, py + 32, npc.name, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'PingFang SC, system-ui, sans-serif',
          color: '#0f172a',
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          padding: { x: 7, y: 3 }
        })
        .setOrigin(0.5, 0)
        .setDepth(1800)
        .setAlpha(0.85);

      const badge = this.add
        .image(px, py - 52, 'emote-dots')
        .setDisplaySize(28, 28)
        .setDepth(1801);

      this.tweens.add({
        targets: badge,
        y: py - 58,
        duration: 850,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      const ref: EntitySpriteRef = {
        tileX: npc.position.x,
        tileY: npc.position.y,
        sprite,
        shadow,
        badge,
        label,
        getTarget: () => ({
          label: `${npc.name} · ${npc.title}`,
          actionText: '对话与学习',
          encounter: { kind: 'npc', npc }
        })
      };

      sprite.on('pointerdown', () => this.handleEntityTap(ref));
      this.entities.push(ref);
    });
  }

  private createChestEntities(): void {
    this.curriculum.chests.forEach((chest: ChestConfig) => {
      const px = chest.position.x * TILE_SIZE + TILE_SIZE / 2;
      const py = chest.position.y * TILE_SIZE + TILE_SIZE / 2;
      const opened = this.saveData.openedChestIds.includes(chest.id);

      const sprite = this.add
        .image(px, py, opened ? 'chest-open' : 'chest-closed')
        .setDisplaySize(58, 58)
        .setDepth(py)
        .setInteractive({ useHandCursor: true });

      const label = this.add
        .text(px, py + 30, opened ? `${chest.name} (已开启)` : chest.name, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'PingFang SC, system-ui, sans-serif',
          color: opened ? '#64748b' : '#78350f',
          backgroundColor: opened ? 'rgba(241, 245, 249, 0.85)' : 'rgba(254, 240, 138, 0.95)',
          padding: { x: 7, y: 3 }
        })
        .setOrigin(0.5, 0)
        .setDepth(1800);

      const badge = this.add
        .image(px, py - 38, opened ? 'emote-star' : 'emote-stars')
        .setDisplaySize(26, 26)
        .setDepth(1801);

      const ref: EntitySpriteRef = {
        tileX: chest.position.x,
        tileY: chest.position.y,
        sprite,
        badge,
        label,
        getTarget: () => {
          const isOpened = this.saveData.openedChestIds.includes(chest.id);
          return {
            label: chest.name,
            actionText: isOpened ? '重温宝箱谜题' : '解谜开宝箱',
            encounter: { kind: 'chest', chest }
          };
        }
      };

      sprite.on('pointerdown', () => this.handleEntityTap(ref));
      this.entities.push(ref);
    });
  }

  private createMonsterEntities(): void {
    this.curriculum.monsters.forEach((monster: MonsterConfig) => {
      const px = monster.position.x * TILE_SIZE + TILE_SIZE / 2;
      const py = monster.position.y * TILE_SIZE + TILE_SIZE / 2;
      const defeated = this.saveData.defeatedMonsterIds.includes(monster.id);

      const sprite = this.add
        .image(px, py - 4, monster.spriteKey)
        .setDisplaySize(68, 68)
        .setDepth(py)
        .setAlpha(defeated ? 0.55 : 1)
        .setInteractive({ useHandCursor: true });

      this.tweens.add({
        targets: sprite,
        scaleX: sprite.scaleX * 1.05,
        scaleY: sprite.scaleY * 0.95,
        duration: 750,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      const label = this.add
        .text(px, py + 32, defeated ? `${monster.name} (已驯服)` : monster.name, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'PingFang SC, system-ui, sans-serif',
          color: defeated ? '#166534' : '#9f1239',
          backgroundColor: defeated ? 'rgba(220, 252, 231, 0.92)' : 'rgba(255, 228, 230, 0.94)',
          padding: { x: 7, y: 3 }
        })
        .setOrigin(0.5, 0)
        .setDepth(1800);

      const badge = this.add
        .image(px, py - 44, defeated ? 'emote-heart' : 'emote-excl')
        .setDisplaySize(28, 28)
        .setDepth(1801);

      const ref: EntitySpriteRef = {
        tileX: monster.position.x,
        tileY: monster.position.y,
        sprite,
        badge,
        label,
        getTarget: () => {
          const isDefeated = this.saveData.defeatedMonsterIds.includes(monster.id);
          return {
            label: monster.name,
            actionText: isDefeated ? '再次切磋复习' : '答题挑战守卫',
            encounter: { kind: 'monster', monster }
          };
        }
      };

      sprite.on('pointerdown', () => this.handleEntityTap(ref));
      this.entities.push(ref);
    });
  }

  private rebuildReviewMonster(): void {
    if (this.reviewEntity) {
      this.reviewEntity.sprite.destroy();
      this.reviewEntity.label?.destroy();
      this.reviewEntity.badge?.destroy();
      this.entities = this.entities.filter((e) => e !== this.reviewEntity);
      this.reviewEntity = null;
    }

    if (this.activeMistakeIds.length === 0) return;

    const rx = 7;
    const ry = 6;
    const px = rx * TILE_SIZE + TILE_SIZE / 2;
    const py = ry * TILE_SIZE + TILE_SIZE / 2;

    const sprite = this.add
      .image(px, py - 6, 'monster-review')
      .setDisplaySize(66, 66)
      .setDepth(py)
      .setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: sprite,
      y: py - 14,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const isMath = this.curriculum.worldId === 'playerB';
    const title = isMath ? `魔法错题书 (${this.activeMistakeIds.length})` : `错题魔典 (${this.activeMistakeIds.length})`;

    const label = this.add
      .text(px, py + 32, title, {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'PingFang SC, system-ui, sans-serif',
        color: '#ffffff',
        backgroundColor: 'rgba(190, 18, 60, 0.92)',
        padding: { x: 8, y: 3 }
      })
      .setOrigin(0.5, 0)
      .setDepth(1802);

    const badge = this.add.image(px, py - 46, 'emote-excl').setDisplaySize(28, 28).setDepth(1803);

    const ref: EntitySpriteRef = {
      tileX: rx,
      tileY: ry,
      sprite,
      label,
      badge,
      getTarget: () => {
        if (this.activeMistakeIds.length === 0) return null;
        return {
          label: isMath ? '错题魔法试炼' : '错题复习试炼',
          actionText: `间隔复习 (${this.activeMistakeIds.length} 题)`,
          encounter: { kind: 'review-monster', mistakeQuestionIds: [...this.activeMistakeIds] }
        };
      }
    };

    sprite.on('pointerdown', () => this.handleEntityTap(ref));
    this.reviewEntity = ref;
    this.entities.push(ref);
  }

  // ================= Boy Mode: Roaming Dinosaurs + Shooting + Loot =================

  private spawnInitialRoamingDinos(): void {
    const spots = [
      { x: 5, y: 2 },
      { x: 10, y: 2 },
      { x: 6, y: 7 },
      { x: 12, y: 8 }
    ];
    spots.forEach((pt, idx) => {
      this.spawnRoamingDinoAt(pt.x, pt.y, idx);
    });
  }

  private spawnRoamingDinoAt(tx: number, ty: number, variant = 0): void {
    const px = tx * TILE_SIZE + TILE_SIZE / 2;
    const py = ty * TILE_SIZE + TILE_SIZE / 2;
    const spriteKeys = ['monster-raptor-minion', 'monster-dino', 'monster-triceratops'];
    const names = ['巡逻迅猛龙', '野性小绿龙', '铁甲小角龙'];
    const v = variant % spriteKeys.length;
    const maxHp = 48 + v * 22;

    const shadow = this.add.image(px, py + 20, 'shadow-oval').setDisplaySize(44, 15).setAlpha(0.35).setDepth(2);
    const sprite = this.add.image(px, py, spriteKeys[v]).setDisplaySize(58, 58).setDepth(py);
    const hpBg = this.add.rectangle(px, py - 34, 44, 6, 0x0f172a, 0.85).setDepth(1700);
    const hpFill = this.add.rectangle(px - 21, py - 34, 42, 4, 0x22c55e).setOrigin(0, 0.5).setDepth(1701);

    this.roamingEnemies.push({
      id: `roam-${Date.now()}-${Math.random()}`,
      name: names[v],
      sprite,
      shadow,
      hpBg,
      hpFill,
      hp: maxHp,
      maxHp,
      homeX: px,
      homeY: py,
      patrolAngle: Math.random() * Math.PI * 2,
      attackCooldown: 1800 + Math.random() * 1200,
      hitFlashTimer: 0,
      rewardCrystals: 8 + v * 4,
      rewardGold: 8 + v * 3,
      rewardExp: 12 + v * 5
    });
  }

  public setFiringHeld(held: boolean): void {
    this.isFireHeld = held;
    if (held) {
      this.fireWeapon();
    }
  }

  public fireWeapon(explicitAngle?: number): void {
    if (this.curriculum.worldId !== 'playerA' || this.isPausedByModal || !this.playerContainer) return;
    if (this.fireCooldownMs > 0) return;

    const upgrades = this.saveData.boyUpgrades || createDefaultBoyUpgrades();
    const metrics = getBoyCombatMetrics(upgrades);
    this.fireCooldownMs = metrics.fireCooldownMs;

    // Auto-aim nearest roaming enemy within sight (smart & friendly for kids!)
    let aimAngle = explicitAngle;
    if (aimAngle === undefined) {
      let bestDist = TILE_SIZE * 6.5;
      let nearest: RoamingEnemy | null = null;
      for (const enemy of this.roamingEnemies) {
        const d = Phaser.Math.Distance.Between(
          this.playerContainer.x,
          this.playerContainer.y,
          enemy.sprite.x,
          enemy.sprite.y
        );
        if (d < bestDist) {
          bestDist = d;
          nearest = enemy;
        }
      }
      aimAngle = nearest
        ? Phaser.Math.Angle.Between(
            this.playerContainer.x,
            this.playerContainer.y,
            nearest.sprite.x,
            nearest.sprite.y
          )
        : this.facingAngle;
    }

    this.facingAngle = aimAngle;
    this.facingLeft = Math.cos(aimAngle) < 0;
    this.playerSprite.setFlipX(this.facingLeft);

    soundManager.playShoot(metrics.effect.id);

    // Muzzle flash burst
    const muzzleX = this.playerContainer.x + Math.cos(aimAngle) * 28;
    const muzzleY = this.playerContainer.y + Math.sin(aimAngle) * 28;
    const muzzle = this.add
      .image(muzzleX, muzzleY, 'pt-muzzle_01')
      .setDisplaySize(36, 36)
      .setTint(metrics.effect.glowHex)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setRotation(aimAngle)
      .setDepth(2100);
    this.tweens.add({
      targets: muzzle,
      scale: 1.5,
      alpha: 0,
      duration: 120,
      onComplete: () => muzzle.destroy()
    });

    // Weapon recoil kick
    if (this.weaponSprite) {
      this.weaponSprite.setRotation(aimAngle);
      this.weaponSprite.setFlipY(Math.cos(aimAngle) < 0);
      this.tweens.add({
        targets: this.weaponSprite,
        x: Math.cos(aimAngle) * 10,
        duration: 60,
        yoyo: true
      });
    }

    // Spawn projectiles according to weapon effect style
    const count = metrics.effect.projectileCount;
    const spreadRad = Phaser.Math.DegToRad(metrics.effect.spreadDeg);
    const speed = metrics.effect.id === 'thunder-nova' ? 430 : 490;

    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : ((i / (count - 1)) - 0.5) * spreadRad;
      const angle = aimAngle + offset;
      const pSprite = this.add
        .image(muzzleX, muzzleY, `proj-${metrics.effect.id}`)
        .setDisplaySize(metrics.effect.id === 'thunder-nova' ? 42 : 30, metrics.effect.id === 'thunder-nova' ? 42 : 30)
        .setRotation(angle)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(2050);

      this.projectiles.push({
        sprite: pSprite,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        damage: metrics.projectileDamage,
        lifeMs: 1150,
        fromPlayer: true,
        effectId: metrics.effect.id,
        aoeRadius: metrics.effect.aoeRadius,
        trailAccum: 0
      });
    }
  }

  private spawnImpactBurst(x: number, y: number, colorHex: number, size = 54): void {
    const ring = this.add
      .image(x, y, 'pt-flare_01')
      .setDisplaySize(size, size)
      .setTint(colorHex)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(2200);

    this.tweens.add({
      targets: ring,
      scaleX: ring.scaleX * 1.9,
      scaleY: ring.scaleY * 1.9,
      alpha: 0,
      duration: 210,
      onComplete: () => ring.destroy()
    });

    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
      const spark = this.add
        .image(x, y, 'pt-spark_03')
        .setDisplaySize(20, 20)
        .setTint(colorHex)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(2201);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(ang) * (24 + Math.random() * 24),
        y: y + Math.sin(ang) * (24 + Math.random() * 24),
        alpha: 0,
        scale: 0.2,
        duration: 240,
        onComplete: () => spark.destroy()
      });
    }
  }

  private showFloatingDamage(x: number, y: number, text: string, color = '#fef08a'): void {
    const txt = this.add
      .text(x, y - 22, text, {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'PingFang SC, system-ui, sans-serif',
        color,
        stroke: '#0f172a',
        strokeThickness: 4
      })
      .setOrigin(0.5)
      .setDepth(2400);

    this.tweens.add({
      targets: txt,
      y: y - 54,
      alpha: 0,
      duration: 620,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy()
    });
  }

  private updateBoyCombat(delta: number): void {
    if (this.fireCooldownMs > 0) this.fireCooldownMs -= delta;
    if (this.invulnTimerMs > 0) this.invulnTimerMs -= delta;
    if (this.isFireHeld && this.fireCooldownMs <= 0) {
      this.fireWeapon();
    }

    // Update weapon sprite aim toward nearest enemy or facing angle
    if (this.weaponSprite) {
      let bestDist = TILE_SIZE * 6.5;
      let targetAngle = this.facingAngle;
      for (const e of this.roamingEnemies) {
        const d = Phaser.Math.Distance.Between(
          this.playerContainer.x,
          this.playerContainer.y,
          e.sprite.x,
          e.sprite.y
        );
        if (d < bestDist) {
          bestDist = d;
          targetAngle = Phaser.Math.Angle.Between(
            this.playerContainer.x,
            this.playerContainer.y,
            e.sprite.x,
            e.sprite.y
          );
        }
      }
      this.weaponSprite.setPosition(Math.cos(targetAngle) * 18, 4 + Math.sin(targetAngle) * 8);
      this.weaponSprite.setRotation(targetAngle);
      this.weaponSprite.setFlipY(Math.cos(targetAngle) < 0);
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const dt = delta / 1000;
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      p.lifeMs -= delta;
      p.trailAccum += delta;

      if (p.fromPlayer && p.trailAccum >= 45) {
        p.trailAccum = 0;
        const glowColor =
          p.effectId === 'twin-flame'
            ? 0xf97316
            : p.effectId === 'triple-spread'
              ? 0x34d399
              : p.effectId === 'thunder-nova'
                ? 0xfacc15
                : 0x38bdf8;
        const tr = this.add
          .image(p.sprite.x, p.sprite.y, 'pt-light_02')
          .setDisplaySize(22, 22)
          .setTint(glowColor)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.7)
          .setDepth(2000);
        this.tweens.add({
          targets: tr,
          alpha: 0,
          scale: 0.25,
          duration: 180,
          onComplete: () => tr.destroy()
        });
      }

      const tx = Math.floor(p.sprite.x / TILE_SIZE);
      const ty = Math.floor(p.sprite.y / TILE_SIZE);
      let destroyed = p.lifeMs <= 0 || !this.isWalkableTile(tx, ty);

      if (!destroyed && p.fromPlayer) {
        for (let ei = this.roamingEnemies.length - 1; ei >= 0; ei--) {
          const enemy = this.roamingEnemies[ei];
          const d = Phaser.Math.Distance.Between(p.sprite.x, p.sprite.y, enemy.sprite.x, enemy.sprite.y);
          if (d < 30) {
            this.damageRoamingEnemy(enemy, ei, p.damage, p.effectId, p.aoeRadius, p.sprite.x, p.sprite.y);
            destroyed = true;
            break;
          }
        }
      } else if (!destroyed && !p.fromPlayer) {
        const dPlayer = Phaser.Math.Distance.Between(
          p.sprite.x,
          p.sprite.y,
          this.playerContainer.x,
          this.playerContainer.y
        );
        if (dPlayer < 24 && this.invulnTimerMs <= 0) {
          this.invulnTimerMs = 900;
          soundManager.playPlayerHurt();
          this.spawnImpactBurst(this.playerContainer.x, this.playerContainer.y, 0xf43f5e, 46);
          this.showFloatingDamage(this.playerContainer.x, this.playerContainer.y, `-${p.damage}`, '#fb7185');
          this.callbacks.onPlayerDamaged(p.damage);
          destroyed = true;
        }
      }

      if (destroyed) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    // Update roaming dinos AI
    for (let i = this.roamingEnemies.length - 1; i >= 0; i--) {
      const e = this.roamingEnemies[i];
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= delta;
        if (e.hitFlashTimer <= 0) e.sprite.clearTint();
      }

      const distToPlayer = Phaser.Math.Distance.Between(
        e.sprite.x,
        e.sprite.y,
        this.playerContainer.x,
        this.playerContainer.y
      );

      let moveX = 0;
      let moveY = 0;
      const dt = delta / 1000;

      if (distToPlayer < TILE_SIZE * 4.5 && distToPlayer > 44) {
        const ang = Phaser.Math.Angle.Between(e.sprite.x, e.sprite.y, this.playerContainer.x, this.playerContainer.y);
        moveX = Math.cos(ang) * 72 * dt;
        moveY = Math.sin(ang) * 72 * dt;
      } else {
        e.patrolAngle += dt * 1.1;
        const targetX = e.homeX + Math.cos(e.patrolAngle) * 52;
        const targetY = e.homeY + Math.sin(e.patrolAngle * 0.8) * 38;
        const ang = Phaser.Math.Angle.Between(e.sprite.x, e.sprite.y, targetX, targetY);
        moveX = Math.cos(ang) * 44 * dt;
        moveY = Math.sin(ang) * 44 * dt;
      }

      if (this.isWalkablePoint(e.sprite.x + moveX, e.sprite.y)) e.sprite.x += moveX;
      if (this.isWalkablePoint(e.sprite.x, e.sprite.y + moveY)) e.sprite.y += moveY;
      if (moveX < -0.2) e.sprite.setFlipX(true);
      else if (moveX > 0.2) e.sprite.setFlipX(false);

      e.sprite.setDepth(e.sprite.y);
      e.shadow.setPosition(e.sprite.x, e.sprite.y + 20);
      e.hpBg.setPosition(e.sprite.x, e.sprite.y - 34);
      e.hpFill.setPosition(e.sprite.x - 21, e.sprite.y - 34);
      e.hpFill.width = Math.max(2, 42 * (e.hp / e.maxHp));

      // Enemy ranged spit when near
      e.attackCooldown -= delta;
      if (distToPlayer < TILE_SIZE * 4.5 && e.attackCooldown <= 0) {
        e.attackCooldown = 2300 + Math.random() * 900;
        const ang = Phaser.Math.Angle.Between(
          e.sprite.x,
          e.sprite.y,
          this.playerContainer.x,
          this.playerContainer.y
        );
        const orb = this.add.image(e.sprite.x, e.sprite.y, 'proj-enemy').setDisplaySize(24, 24).setDepth(2040);
        this.projectiles.push({
          sprite: orb,
          vx: Math.cos(ang) * 210,
          vy: Math.sin(ang) * 210,
          damage: 8,
          lifeMs: 1400,
          fromPlayer: false,
          effectId: 'spark',
          aoeRadius: 0,
          trailAccum: 0
        });
      }

      // Contact hurt check
      if (distToPlayer < 30 && this.invulnTimerMs <= 0) {
        this.invulnTimerMs = 950;
        soundManager.playPlayerHurt();
        this.showFloatingDamage(this.playerContainer.x, this.playerContainer.y, '-10', '#fb7185');
        this.callbacks.onPlayerDamaged(10);
      }
    }

    // Loot drop magnetic pickup
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const drop = this.lootDrops[i];
      drop.bobPhase += delta * 0.005;
      drop.sprite.y += Math.sin(drop.bobPhase) * 0.25;

      const d = Phaser.Math.Distance.Between(
        drop.sprite.x,
        drop.sprite.y,
        this.playerContainer.x,
        this.playerContainer.y
      );
      if (d < TILE_SIZE * 2.2) {
        const ang = Phaser.Math.Angle.Between(
          drop.sprite.x,
          drop.sprite.y,
          this.playerContainer.x,
          this.playerContainer.y
        );
        drop.sprite.x += Math.cos(ang) * 300 * (delta / 1000);
        drop.sprite.y += Math.sin(ang) * 300 * (delta / 1000);
      }
      if (d < 26) {
        soundManager.playCorrect();
        this.showFloatingDamage(
          this.playerContainer.x,
          this.playerContainer.y - 12,
          `+${drop.crystals}晶石 +${drop.gold}金币`,
          '#38bdf8'
        );
        this.callbacks.onCollectCombatLoot(drop.crystals, drop.gold, drop.exp, drop.label);
        drop.sprite.destroy();
        this.lootDrops.splice(i, 1);
      }
    }

    // Respawn timers
    for (let i = this.enemyRespawnTimers.length - 1; i >= 0; i--) {
      this.enemyRespawnTimers[i].delayMs -= delta;
      if (this.enemyRespawnTimers[i].delayMs <= 0) {
        const t = this.enemyRespawnTimers[i];
        const tx = Math.floor(t.homeX / TILE_SIZE);
        const ty = Math.floor(t.homeY / TILE_SIZE);
        this.spawnRoamingDinoAt(tx, ty, Math.floor(Math.random() * 3));
        this.enemyRespawnTimers.splice(i, 1);
      }
    }
  }

  private damageRoamingEnemy(
    primary: RoamingEnemy,
    _idx: number,
    damage: number,
    effectId: WeaponEffectId,
    aoeRadius: number,
    hitX: number,
    hitY: number
  ): void {
    soundManager.playHit();
    const colorMap: Record<WeaponEffectId, number> = {
      spark: 0x38bdf8,
      'twin-flame': 0xf97316,
      'triple-spread': 0x34d399,
      'thunder-nova': 0xfacc15
    };
    this.spawnImpactBurst(hitX, hitY, colorMap[effectId], aoeRadius > 40 ? 96 : 56);

    if (effectId === 'thunder-nova') {
      this.cameras.main.shake(90, 0.004);
    }

    const targets: RoamingEnemy[] = [primary];
    if (aoeRadius > 0) {
      this.roamingEnemies.forEach((other) => {
        if (other !== primary) {
          const d = Phaser.Math.Distance.Between(hitX, hitY, other.sprite.x, other.sprite.y);
          if (d <= aoeRadius) targets.push(other);
        }
      });
    }

    targets.forEach((enemy) => {
      const dmg = enemy === primary ? damage : Math.round(damage * 0.65);
      enemy.hp -= dmg;
      enemy.sprite.setTint(0xffffff);
      enemy.hitFlashTimer = 110;
      this.showFloatingDamage(enemy.sprite.x, enemy.sprite.y, `-${dmg}`, effectId === 'thunder-nova' ? '#fde047' : '#ffffff');
    });

    for (let i = this.roamingEnemies.length - 1; i >= 0; i--) {
      const e = this.roamingEnemies[i];
      if (e.hp <= 0) {
        soundManager.playMonsterDefeat();
        this.spawnImpactBurst(e.sprite.x, e.sprite.y, 0xfde047, 88);

        // Drop crystal pickup
        const crystalImg = this.add.image(e.sprite.x, e.sprite.y, 'pickup-crystal').setDisplaySize(34, 34).setDepth(e.sprite.y);
        this.lootDrops.push({
          sprite: crystalImg,
          crystals: e.rewardCrystals,
          gold: e.rewardGold,
          exp: e.rewardExp,
          label: e.name,
          bobPhase: 0
        });

        this.enemyRespawnTimers.push({
          homeX: e.homeX,
          homeY: e.homeY,
          delayMs: 8500
        });

        e.sprite.destroy();
        e.shadow.destroy();
        e.hpBg.destroy();
        e.hpFill.destroy();
        this.roamingEnemies.splice(i, 1);
      }
    }
  }

  private handleEntityTap(ref: EntitySpriteRef): void {
    if (this.isPausedByModal) return;
    const dist = Phaser.Math.Distance.Between(
      this.playerContainer.x,
      this.playerContainer.y,
      ref.sprite.x,
      ref.sprite.y
    );
    if (dist <= TILE_SIZE * 2.2) {
      const target = ref.getTarget();
      if (target) {
        soundManager.playClick();
        this.callbacks.onTriggerEncounter(target.encounter);
      }
    }
  }

  public setJoystickVector(x: number, y: number): void {
    this.joystickVec.x = x;
    this.joystickVec.y = y;
  }

  public setModalPaused(paused: boolean): void {
    this.isPausedByModal = paused;
    if (paused) {
      this.joystickVec = { x: 0, y: 0 };
      this.isFireHeld = false;
    }
  }

  public triggerNearbyInteraction(): void {
    if (this.isPausedByModal) return;
    const found = this.findNearestTarget();
    if (found) {
      soundManager.playClick();
      this.callbacks.onTriggerEncounter(found.target.encounter);
    }
  }

  private refreshBoyVisuals(): void {
    if (this.curriculum.worldId !== 'playerA') return;
    const upgrades = this.saveData.boyUpgrades || createDefaultBoyUpgrades();
    if (this.weaponSprite) {
      this.weaponSprite.setTexture(`weapon-${upgrades.activeEffectId}`);
    }
    if (this.playerShieldRing) {
      this.playerShieldRing.setVisible(upgrades.hpLevel >= 2);
      this.playerShieldRing.setStrokeStyle(
        2.5,
        upgrades.hpLevel >= 4 ? 0xfacc15 : 0x38bdf8,
        0.8
      );
    }
  }

  public syncSaveState(saveData: PlayerSaveData, activeMistakeIds: string[]): void {
    this.saveData = saveData;
    this.activeMistakeIds = activeMistakeIds;
    if (!this.isSceneReady) return;

    // Refresh chest & monster visual states
    this.entities.forEach((ref) => {
      const target = ref.getTarget();
      if (!target) return;
      if (target.encounter.kind === 'chest') {
        const chest = target.encounter.chest;
        const opened = this.saveData.openedChestIds.includes(chest.id);
        ref.sprite.setTexture(opened ? 'chest-open' : 'chest-closed');
        ref.badge?.setTexture(opened ? 'emote-star' : 'emote-stars');
        ref.label?.setText(opened ? `${chest.name} (已开启)` : chest.name);
        ref.label?.setColor(opened ? '#64748b' : '#78350f');
      } else if (target.encounter.kind === 'monster') {
        const monster = target.encounter.monster;
        const defeated = this.saveData.defeatedMonsterIds.includes(monster.id);
        ref.sprite.setAlpha(defeated ? 0.55 : 1);
        ref.badge?.setTexture(defeated ? 'emote-heart' : 'emote-excl');
        ref.label?.setText(defeated ? `${monster.name} (已驯服)` : monster.name);
        ref.label?.setColor(defeated ? '#166534' : '#9f1239');
      }
    });

    if (this.curriculum.worldId === 'playerA') {
      this.refreshBoyVisuals();
    } else if (this.curriculum.worldId === 'playerB') {
      const wardrobe = saveData.girlWardrobe || createDefaultGirlWardrobe();
      const hash = JSON.stringify(wardrobe.equipped);
      if (hash !== this.lastWardrobeHash) {
        this.lastWardrobeHash = hash;
        void syncGirlDollPhaserTextures(this, wardrobe).then(() => {
          if (this.playerSprite && this.textures.exists('girl-hero-idle')) {
            this.playerSprite.setTexture('girl-hero-idle').setDisplaySize(76, 94);
          }
        });
      }
    }

    this.rebuildReviewMonster();
    this.lastNearbyKey = null;
    this.updateNearbyTarget();
  }

  public update(_time: number, delta: number): void {
    if (!this.playerContainer || this.isPausedByModal) return;

    let vx = this.joystickVec.x;
    let vy = this.joystickVec.y;

    if (this.cursors && this.keys) {
      if (this.cursors.left.isDown || this.keys.a.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.keys.d.isDown) vx += 1;
      if (this.cursors.up.isDown || this.keys.w.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.keys.s.isDown) vy += 1;

      if (
        Phaser.Input.Keyboard.JustDown(this.keys.space) ||
        Phaser.Input.Keyboard.JustDown(this.keys.enter)
      ) {
        this.triggerNearbyInteraction();
      }
      if (
        this.curriculum.worldId === 'playerA' &&
        (this.keys.j.isDown || this.keys.f.isDown)
      ) {
        this.fireWeapon();
      }
    }

    const mag = Math.hypot(vx, vy);
    const isMoving = mag > 0.08;

    if (isMoving) {
      const normX = mag > 1 ? vx / mag : vx;
      const normY = mag > 1 ? vy / mag : vy;
      const speed = 225 * (delta / 1000);

      const nextX = this.playerContainer.x + normX * speed;
      const nextY = this.playerContainer.y + normY * speed;

      if (this.canStandAt(nextX, this.playerContainer.y)) {
        this.playerContainer.x = nextX;
      }
      if (this.canStandAt(this.playerContainer.x, nextY)) {
        this.playerContainer.y = nextY;
      }

      this.facingAngle = Math.atan2(normY, normX);
      if (normX < -0.15) {
        this.facingLeft = true;
        this.playerSprite.setFlipX(true);
      } else if (normX > 0.15) {
        this.facingLeft = false;
        this.playerSprite.setFlipX(false);
      }

      // Smooth Walk Frame Animation
      this.walkAnimTimer += delta;
      if (this.walkAnimTimer >= 110) {
        this.walkAnimTimer = 0;
        this.walkFrameIdx = (this.walkFrameIdx + 1) % 8;
        if (this.curriculum.worldId === 'playerA') {
          this.playerSprite.setTexture(`male-adv-walk${this.walkFrameIdx}`);
        } else {
          const poseKey = this.walkFrameIdx % 2 === 0 ? 'girl-hero-walkA' : 'girl-hero-walkB';
          if (this.textures.exists(poseKey)) {
            this.playerSprite.setTexture(poseKey);
          }
        }
      }

      // Girl trail sparkles / Boy dust puffs
      this.trailCooldownMs -= delta;
      if (this.trailCooldownMs <= 0) {
        this.spawnMovementTrail();
        this.trailCooldownMs = this.curriculum.worldId === 'playerB' ? 115 : 190;
      }

      this.stepSoundCooldown -= delta;
      if (this.stepSoundCooldown <= 0) {
        soundManager.playStep();
        this.stepSoundCooldown = 250;
      }

      const curTileX = Math.floor(this.playerContainer.x / TILE_SIZE);
      const curTileY = Math.floor(this.playerContainer.y / TILE_SIZE);
      if (curTileX !== this.lastSavedTile.x || curTileY !== this.lastSavedTile.y) {
        this.lastSavedTile = { x: curTileX, y: curTileY };
        this.callbacks.onPositionSave(curTileX, curTileY);
      }
    } else {
      if (this.curriculum.worldId === 'playerA') {
        this.playerSprite.setTexture('male-adv-idle');
      } else if (this.textures.exists('girl-hero-idle')) {
        this.playerSprite.setTexture('girl-hero-idle');
      }
    }

    this.playerContainer.setDepth(this.playerContainer.y);

    if (this.curriculum.worldId === 'playerA') {
      this.updateBoyCombat(delta);
    }

    this.updateNearbyTarget();
  }

  private spawnMovementTrail(): void {
    if (this.curriculum.worldId === 'playerB') {
      const wardrobe = this.saveData.girlWardrobe || createDefaultGirlWardrobe();
      const aura = getWardrobeItem(wardrobe.equipped.aura);
      const texKey = aura.previewStyleKey === 'magic-circle' ? 'pt-magic_04' : 'pt-star_06';
      const tintHex = parseInt(aura.primaryColor.replace('#', ''), 16) || 0xf472b6;
      const p = this.add
        .image(
          this.playerContainer.x + (Math.random() - 0.5) * 16,
          this.playerContainer.y + 18,
          texKey
        )
        .setDisplaySize(22, 22)
        .setTint(tintHex)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.85)
        .setDepth(this.playerContainer.y - 5);
      this.tweens.add({
        targets: p,
        y: p.y - 16,
        alpha: 0,
        scale: 0.25,
        duration: 480,
        onComplete: () => p.destroy()
      });
    } else {
      const puff = this.add
        .image(this.playerContainer.x, this.playerContainer.y + 22, 'pt-circle_05')
        .setDisplaySize(16, 12)
        .setTint(0xe2e8f0)
        .setAlpha(0.42)
        .setDepth(3);
      this.tweens.add({
        targets: puff,
        scale: 1.5,
        alpha: 0,
        duration: 300,
        onComplete: () => puff.destroy()
      });
    }
  }

  private canStandAt(px: number, py: number): boolean {
    const r = 15;
    const points = [
      { x: px - r, y: py - r + 10 },
      { x: px + r, y: py - r + 10 },
      { x: px - r, y: py + r },
      { x: px + r, y: py + r }
    ];
    return points.every((pt) => this.isWalkablePoint(pt.x, pt.y));
  }

  private isWalkablePoint(px: number, py: number): boolean {
    return this.isWalkableTile(Math.floor(px / TILE_SIZE), Math.floor(py / TILE_SIZE));
  }

  private isWalkableTile(tx: number, ty: number): boolean {
    const { map } = this.curriculum;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
    const tile = map.layout[ty]?.[tx];
    return tile !== 1 && tile !== 3;
  }

  private findNearestTarget(): { target: NearbyTarget; ref: EntitySpriteRef } | null {
    if (!this.playerContainer) return null;
    const maxDist = TILE_SIZE * 1.65;
    let bestDist = Infinity;
    let best: { target: NearbyTarget; ref: EntitySpriteRef } | null = null;

    for (const entity of this.entities) {
      const dist = Phaser.Math.Distance.Between(
        this.playerContainer.x,
        this.playerContainer.y,
        entity.sprite.x,
        entity.sprite.y
      );
      if (dist <= maxDist && dist < bestDist) {
        const target = entity.getTarget();
        if (target) {
          bestDist = dist;
          best = { target, ref: entity };
        }
      }
    }
    return best;
  }

  private updateNearbyTarget(): void {
    if (!this.isSceneReady || !this.targetRing) return;
    const found = this.findNearestTarget();
    if (found) {
      this.targetRing.setPosition(found.ref.sprite.x, found.ref.sprite.y + 22);
      this.targetRing.setVisible(true);
    } else {
      this.targetRing.setVisible(false);
    }

    const key = found ? `${found.target.label}|${found.target.actionText}` : null;
    if (key !== this.lastNearbyKey) {
      this.lastNearbyKey = key;
      this.callbacks.onNearbyTargetChange(found ? found.target : null);
    }
  }
}
