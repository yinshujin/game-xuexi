import Phaser from 'phaser';
import {
  ActiveEncounter,
  ChestConfig,
  CurriculumData,
  MonsterConfig,
  NpcConfig,
  PlayerSaveData
} from '../types/game';
import { ensureProceduralTextures } from './proceduralArt';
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
}

interface EntitySpriteRef {
  tileX: number;
  tileY: number;
  sprite: Phaser.GameObjects.Image;
  badge?: Phaser.GameObjects.Text;
  label?: Phaser.GameObjects.Text;
  getTarget: () => NearbyTarget | null;
}

export class WorldScene extends Phaser.Scene {
  private curriculum!: CurriculumData;
  private saveData!: PlayerSaveData;
  private activeMistakeIds: string[] = [];
  private callbacks!: WorldSceneCallbacks;

  private player!: Phaser.GameObjects.Image;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
  };

  private joystickVec = { x: 0, y: 0 };
  private isPausedByModal = false;
  private entities: EntitySpriteRef[] = [];
  private reviewEntity: EntitySpriteRef | null = null;
  private lastNearbyKey: string | null = null;
  private stepSoundCooldown = 0;
  private lastSavedTile = { x: -1, y: -1 };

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

  public create(): void {
    const { map, worldId } = this.curriculum;
    const tileSize = map.tileSize;

    ensureProceduralTextures(this, map.theme);

    // Build tilemap floor and obstacles
    for (let row = 0; row < map.height; row++) {
      for (let col = 0; col < map.width; col++) {
        const tileVal = map.layout[row]?.[col] ?? 0;
        const img = this.add.image(
          col * tileSize + tileSize / 2,
          row * tileSize + tileSize / 2,
          `${map.theme}-tile-${tileVal}`
        );
        img.setDepth(0);
      }
    }

    // Entities container list
    this.entities = [];
    this.createNpcEntities();
    this.createChestEntities();
    this.createMonsterEntities();
    this.rebuildReviewMonster();

    // Hero sprite
    const spawn = this.saveData.lastPosition || map.spawn;
    const validSpawn = this.isWalkableTile(spawn.x, spawn.y) ? spawn : map.spawn;
    const heroKey = worldId === 'playerA' ? 'hero-playerA' : 'hero-playerB';

    this.player = this.add.image(
      validSpawn.x * tileSize + tileSize / 2,
      validSpawn.y * tileSize + tileSize / 2,
      heroKey
    );
    this.player.setDepth(20);
    this.lastSavedTile = { x: validSpawn.x, y: validSpawn.y };

    // Camera setup
    const worldW = map.width * tileSize;
    const worldH = map.height * tileSize;
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);
    this.updateCameraZoom();

    this.scale.on('resize', () => {
      this.updateCameraZoom();
    });

    // Keyboard controls
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        enter: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER)
      };
    }
  }

  private updateCameraZoom(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const minDim = Math.min(w, h);
    const zoom = minDim < 480 ? 1.15 : minDim < 768 ? 1.3 : 1.45;
    this.cameras.main.setZoom(zoom);
  }

  private createNpcEntities(): void {
    const tileSize = this.curriculum.map.tileSize;
    this.curriculum.npcs.forEach((npc: NpcConfig) => {
      const px = npc.position.x * tileSize + tileSize / 2;
      const py = npc.position.y * tileSize + tileSize / 2;

      const sprite = this.add.image(px, py, npc.spriteKey).setDepth(12).setInteractive({ useHandCursor: true });
      this.tweens.add({
        targets: sprite,
        y: py - 3,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      const label = this.add
        .text(px, py + 28, npc.name, {
          fontSize: '11px',
          fontFamily: 'system-ui, sans-serif',
          color: '#ffffff',
          backgroundColor: 'rgba(15, 23, 42, 0.78)',
          padding: { x: 5, y: 2 }
        })
        .setOrigin(0.5, 0)
        .setDepth(15);

      const badge = this.add
        .text(px, py - 30, '💬', { fontSize: '15px' })
        .setOrigin(0.5)
        .setDepth(16);

      const ref: EntitySpriteRef = {
        tileX: npc.position.x,
        tileY: npc.position.y,
        sprite,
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
    const tileSize = this.curriculum.map.tileSize;
    this.curriculum.chests.forEach((chest: ChestConfig) => {
      const px = chest.position.x * tileSize + tileSize / 2;
      const py = chest.position.y * tileSize + tileSize / 2;
      const opened = this.saveData.openedChestIds.includes(chest.id);

      const sprite = this.add
        .image(px, py, opened ? 'chest-open' : 'chest-closed')
        .setDepth(11)
        .setInteractive({ useHandCursor: true });

      const label = this.add
        .text(px, py + 26, opened ? `${chest.name}(已开)` : chest.name, {
          fontSize: '10px',
          fontFamily: 'system-ui, sans-serif',
          color: opened ? '#cbd5e1' : '#fef08a',
          backgroundColor: 'rgba(15, 23, 42, 0.78)',
          padding: { x: 4, y: 2 }
        })
        .setOrigin(0.5, 0)
        .setDepth(15);

      const badge = this.add
        .text(px, py - 28, opened ? '✨' : '🎁', { fontSize: '14px' })
        .setOrigin(0.5)
        .setDepth(16);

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
            actionText: isOpened ? '宝箱已开启' : '解谜开宝箱',
            encounter: { kind: 'chest', chest }
          };
        }
      };

      sprite.on('pointerdown', () => this.handleEntityTap(ref));
      this.entities.push(ref);
    });
  }

  private createMonsterEntities(): void {
    const tileSize = this.curriculum.map.tileSize;
    this.curriculum.monsters.forEach((monster: MonsterConfig) => {
      const px = monster.position.x * tileSize + tileSize / 2;
      const py = monster.position.y * tileSize + tileSize / 2;
      const defeated = this.saveData.defeatedMonsterIds.includes(monster.id);

      const sprite = this.add
        .image(px, py, monster.spriteKey)
        .setDepth(12)
        .setAlpha(defeated ? 0.55 : 1)
        .setInteractive({ useHandCursor: true });

      this.tweens.add({
        targets: sprite,
        scaleX: 1.06,
        scaleY: 0.94,
        duration: 750,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      const label = this.add
        .text(px, py + 28, defeated ? `${monster.name}(已驯服)` : monster.name, {
          fontSize: '10px',
          fontFamily: 'system-ui, sans-serif',
          color: defeated ? '#86efac' : '#fda4af',
          backgroundColor: 'rgba(15, 23, 42, 0.8)',
          padding: { x: 4, y: 2 }
        })
        .setOrigin(0.5, 0)
        .setDepth(15);

      const badge = this.add
        .text(px, py - 30, defeated ? '⭐' : '⚔️', { fontSize: '14px' })
        .setOrigin(0.5)
        .setDepth(16);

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
            actionText: isDefeated ? '再次切磋复习' : '答题攻击挑战',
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

    const tileSize = this.curriculum.map.tileSize;
    const rx = 7;
    const ry = 6;
    const px = rx * tileSize + tileSize / 2;
    const py = ry * tileSize + tileSize / 2;

    const sprite = this.add.image(px, py, 'monster-review').setDepth(13).setInteractive({ useHandCursor: true });
    this.tweens.add({
      targets: sprite,
      y: py - 5,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const isMath = this.curriculum.worldId === 'playerB';
    const title = isMath ? `魔法复习试炼(${this.activeMistakeIds.length})` : `复习小怪(${this.activeMistakeIds.length})`;

    const label = this.add
      .text(px, py + 28, title, {
        fontSize: '11px',
        fontFamily: 'system-ui, sans-serif',
        color: '#fef08a',
        backgroundColor: 'rgba(131, 24, 67, 0.9)',
        padding: { x: 5, y: 2 }
      })
      .setOrigin(0.5, 0)
      .setDepth(16);

    const badge = this.add
      .text(px, py - 32, '📖!', { fontSize: '15px' })
      .setOrigin(0.5)
      .setDepth(17);

    const ref: EntitySpriteRef = {
      tileX: rx,
      tileY: ry,
      sprite,
      label,
      badge,
      getTarget: () => {
        if (this.activeMistakeIds.length === 0) return null;
        return {
          label: isMath ? '错题魔法试炼' : '错题复习小怪',
          actionText: `间隔复习 (${this.activeMistakeIds.length} 题)`,
          encounter: { kind: 'review-monster', mistakeQuestionIds: [...this.activeMistakeIds] }
        };
      }
    };

    sprite.on('pointerdown', () => this.handleEntityTap(ref));
    this.reviewEntity = ref;
    this.entities.push(ref);
  }

  private handleEntityTap(ref: EntitySpriteRef): void {
    if (this.isPausedByModal) return;
    const dist = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      ref.sprite.x,
      ref.sprite.y
    );
    if (dist <= this.curriculum.map.tileSize * 2.1) {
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
    }
  }

  public triggerNearbyInteraction(): void {
    if (this.isPausedByModal) return;
    const target = this.findNearestTarget();
    if (target) {
      soundManager.playClick();
      this.callbacks.onTriggerEncounter(target.encounter);
    }
  }

  public syncSaveState(saveData: PlayerSaveData, activeMistakeIds: string[]): void {
    this.saveData = saveData;
    this.activeMistakeIds = activeMistakeIds;

    // Refresh chest & monster visual states
    this.entities.forEach((ref) => {
      const target = ref.getTarget();
      if (!target) return;
      if (target.encounter.kind === 'chest') {
        const chest = target.encounter.chest;
        const opened = this.saveData.openedChestIds.includes(chest.id);
        ref.sprite.setTexture(opened ? 'chest-open' : 'chest-closed');
        ref.badge?.setText(opened ? '✨' : '🎁');
        ref.label?.setText(opened ? `${chest.name}(已开)` : chest.name);
        ref.label?.setColor(opened ? '#cbd5e1' : '#fef08a');
      } else if (target.encounter.kind === 'monster') {
        const monster = target.encounter.monster;
        const defeated = this.saveData.defeatedMonsterIds.includes(monster.id);
        ref.sprite.setAlpha(defeated ? 0.55 : 1);
        ref.badge?.setText(defeated ? '⭐' : '⚔️');
        ref.label?.setText(defeated ? `${monster.name}(已驯服)` : monster.name);
        ref.label?.setColor(defeated ? '#86efac' : '#fda4af');
      }
    });

    this.rebuildReviewMonster();
    this.lastNearbyKey = null;
    this.updateNearbyTarget();
  }

  public update(_time: number, delta: number): void {
    if (!this.player || this.isPausedByModal) return;

    let vx = this.joystickVec.x;
    let vy = this.joystickVec.y;

    if (this.cursors && this.wasd) {
      if (this.cursors.left.isDown || this.wasd.left.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.wasd.right.isDown) vx += 1;
      if (this.cursors.up.isDown || this.wasd.up.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.wasd.down.isDown) vy += 1;

      if (
        Phaser.Input.Keyboard.JustDown(this.wasd.space) ||
        Phaser.Input.Keyboard.JustDown(this.wasd.enter)
      ) {
        this.triggerNearbyInteraction();
      }
    }

    const mag = Math.hypot(vx, vy);
    if (mag > 0.08) {
      const normX = mag > 1 ? vx / mag : vx;
      const normY = mag > 1 ? vy / mag : vy;
      const speed = 175 * (delta / 1000);

      const nextX = this.player.x + normX * speed;
      const nextY = this.player.y + normY * speed;

      // Axis-separated collision for smooth wall sliding
      if (this.canStandAt(nextX, this.player.y)) {
        this.player.x = nextX;
      }
      if (this.canStandAt(this.player.x, nextY)) {
        this.player.y = nextY;
      }

      if (normX < -0.15) this.player.setFlipX(true);
      else if (normX > 0.15) this.player.setFlipX(false);

      this.stepSoundCooldown -= delta;
      if (this.stepSoundCooldown <= 0) {
        soundManager.playStep();
        this.stepSoundCooldown = 260;
      }

      const tileSize = this.curriculum.map.tileSize;
      const curTileX = Math.floor(this.player.x / tileSize);
      const curTileY = Math.floor(this.player.y / tileSize);
      if (curTileX !== this.lastSavedTile.x || curTileY !== this.lastSavedTile.y) {
        this.lastSavedTile = { x: curTileX, y: curTileY };
        this.callbacks.onPositionSave(curTileX, curTileY);
      }
    }

    this.updateNearbyTarget();
  }

  private canStandAt(px: number, py: number): boolean {
    const r = 13;
    const points = [
      { x: px - r, y: py - r + 8 },
      { x: px + r, y: py - r + 8 },
      { x: px - r, y: py + r },
      { x: px + r, y: py + r }
    ];
    const tileSize = this.curriculum.map.tileSize;
    return points.every((pt) => {
      const tx = Math.floor(pt.x / tileSize);
      const ty = Math.floor(pt.y / tileSize);
      return this.isWalkableTile(tx, ty);
    });
  }

  private isWalkableTile(tx: number, ty: number): boolean {
    const { map } = this.curriculum;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
    const tile = map.layout[ty]?.[tx];
    // 1 (water) and 3 (tree/pillar) are solid obstacles
    return tile !== 1 && tile !== 3;
  }

  private findNearestTarget(): NearbyTarget | null {
    const maxDist = this.curriculum.map.tileSize * 1.55;
    let bestDist = Infinity;
    let bestTarget: NearbyTarget | null = null;

    for (const entity of this.entities) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        entity.sprite.x,
        entity.sprite.y
      );
      if (dist <= maxDist && dist < bestDist) {
        const target = entity.getTarget();
        if (target) {
          bestDist = dist;
          bestTarget = target;
        }
      }
    }
    return bestTarget;
  }

  private updateNearbyTarget(): void {
    const target = this.findNearestTarget();
    const key = target ? `${target.label}|${target.actionText}` : null;
    if (key !== this.lastNearbyKey) {
      this.lastNearbyKey = key;
      this.callbacks.onNearbyTargetChange(target);
    }
  }
}
