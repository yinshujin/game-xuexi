import Phaser from 'phaser';

type ThemeKind = 'dino-island' | 'star-academy';

function drawPixelRect(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number,
  alpha = 1
): void {
  g.fillStyle(color, alpha);
  g.fillRect(x, y, w, h);
}

function generateTextureFromDrawer(
  scene: Phaser.Scene,
  key: string,
  size: number,
  draw: (g: Phaser.GameObjects.Graphics) => void
): void {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, size, size);
  g.destroy();
}

export function ensureProceduralTextures(scene: Phaser.Scene, theme: ThemeKind): void {
  const S = 48;

  // 1. Tiles (themed)
  const tilePrefix = `${theme}-tile`;

  // Tile 0: Grass / Academy Lawn
  generateTextureFromDrawer(scene, `${tilePrefix}-0`, S, (g) => {
    const base = theme === 'dino-island' ? 0x4ade80 : 0x6ee7b7;
    const shade = theme === 'dino-island' ? 0x22c55e : 0x34d399;
    const accent = theme === 'dino-island' ? 0x86efac : 0xc4b5fd;
    drawPixelRect(g, 0, 0, S, S, base);
    drawPixelRect(g, 6, 10, 4, 4, shade);
    drawPixelRect(g, 28, 30, 6, 4, shade);
    drawPixelRect(g, 36, 12, 4, 6, accent, 0.7);
    drawPixelRect(g, 14, 34, 4, 4, accent, 0.7);
  });

  // Tile 1: Water / Starry Moat
  generateTextureFromDrawer(scene, `${tilePrefix}-1`, S, (g) => {
    const base = theme === 'dino-island' ? 0x0284c7 : 0x312e81;
    const wave = theme === 'dino-island' ? 0x38bdf8 : 0x818cf8;
    const sparkle = theme === 'dino-island' ? 0xbae6fd : 0xfde047;
    drawPixelRect(g, 0, 0, S, S, base);
    drawPixelRect(g, 6, 12, 16, 4, wave, 0.75);
    drawPixelRect(g, 24, 30, 16, 4, wave, 0.75);
    drawPixelRect(g, 32, 10, 4, 4, sparkle, 0.9);
    drawPixelRect(g, 12, 36, 4, 4, sparkle, 0.8);
  });

  // Tile 2: Path
  generateTextureFromDrawer(scene, `${tilePrefix}-2`, S, (g) => {
    const base = theme === 'dino-island' ? 0xfde68a : 0xe9d5ff;
    const stone = theme === 'dino-island' ? 0xf59e0b : 0xc084fc;
    const light = theme === 'dino-island' ? 0xfef3c7 : 0xf5f3ff;
    drawPixelRect(g, 0, 0, S, S, base);
    drawPixelRect(g, 4, 6, 16, 12, light, 0.65);
    drawPixelRect(g, 26, 26, 16, 14, light, 0.65);
    drawPixelRect(g, 24, 8, 12, 8, stone, 0.28);
    drawPixelRect(g, 8, 28, 10, 10, stone, 0.28);
  });

  // Tile 3: Tree / Crystal Pillar
  generateTextureFromDrawer(scene, `${tilePrefix}-3`, S, (g) => {
    const grass = theme === 'dino-island' ? 0x4ade80 : 0x6ee7b7;
    drawPixelRect(g, 0, 0, S, S, grass);
    if (theme === 'dino-island') {
      // Palm/Pixel Tree
      drawPixelRect(g, 20, 28, 8, 16, 0x92400e);
      drawPixelRect(g, 10, 12, 28, 18, 0x15803d);
      drawPixelRect(g, 14, 6, 20, 14, 0x16a34a);
      drawPixelRect(g, 18, 10, 8, 6, 0x4ade80);
    } else {
      // Crystal Star Tree
      drawPixelRect(g, 20, 30, 8, 14, 0x6d28d9);
      drawPixelRect(g, 10, 14, 28, 18, 0x9333ea);
      drawPixelRect(g, 14, 6, 20, 14, 0xc084fc);
      drawPixelRect(g, 21, 10, 6, 6, 0xfef08a);
    }
  });

  // Tile 4: Flowers / Glowing Mushrooms
  generateTextureFromDrawer(scene, `${tilePrefix}-4`, S, (g) => {
    const base = theme === 'dino-island' ? 0x4ade80 : 0x6ee7b7;
    drawPixelRect(g, 0, 0, S, S, base);
    const petalA = theme === 'dino-island' ? 0xf43f5e : 0xf472b6;
    const petalB = theme === 'dino-island' ? 0xfacc15 : 0x38bdf8;
    drawPixelRect(g, 10, 12, 10, 10, petalA);
    drawPixelRect(g, 13, 15, 4, 4, 0xffffff);
    drawPixelRect(g, 28, 28, 10, 10, petalB);
    drawPixelRect(g, 31, 31, 4, 4, 0xfef08a);
  });

  // Tile 5: Bridge / Stone Plaza
  generateTextureFromDrawer(scene, `${tilePrefix}-5`, S, (g) => {
    const base = theme === 'dino-island' ? 0xd97706 : 0xa855f7;
    const plank = theme === 'dino-island' ? 0xfbbf24 : 0xd8b4fe;
    const line = theme === 'dino-island' ? 0x92400e : 0x6b21a8;
    drawPixelRect(g, 0, 0, S, S, base);
    for (let y = 4; y < S; y += 12) {
      drawPixelRect(g, 2, y, S - 4, 8, plank);
      drawPixelRect(g, 2, y + 8, S - 4, 2, line);
    }
  });

  // 2. Hero Sprites
  generateTextureFromDrawer(scene, 'hero-playerA', S, (g) => {
    // Shadow
    drawPixelRect(g, 12, 40, 24, 5, 0x0f172a, 0.35);
    // Cape
    drawPixelRect(g, 10, 22, 28, 14, 0xef4444);
    // Armor Body
    drawPixelRect(g, 14, 22, 20, 16, 0x3b82f6);
    drawPixelRect(g, 18, 24, 12, 8, 0x93c5fd);
    // Legs
    drawPixelRect(g, 15, 38, 7, 6, 0x1e3a8a);
    drawPixelRect(g, 26, 38, 7, 6, 0x1e3a8a);
    // Helmet & Face
    drawPixelRect(g, 13, 6, 22, 16, 0x60a5fa);
    drawPixelRect(g, 16, 12, 16, 9, 0xfef3c7);
    // Eyes
    drawPixelRect(g, 18, 14, 4, 4, 0x0f172a);
    drawPixelRect(g, 26, 14, 4, 4, 0x0f172a);
    // Helmet Plume
    drawPixelRect(g, 20, 2, 8, 5, 0xfacc15);
    // Tiny Sword
    drawPixelRect(g, 36, 18, 4, 16, 0xe2e8f0);
    drawPixelRect(g, 34, 30, 8, 3, 0xf59e0b);
  });

  generateTextureFromDrawer(scene, 'hero-playerB', S, (g) => {
    // Shadow
    drawPixelRect(g, 12, 40, 24, 5, 0x1e1b4b, 0.35);
    // Dress / Cloak
    drawPixelRect(g, 13, 22, 22, 17, 0xc084fc);
    drawPixelRect(g, 16, 24, 16, 12, 0xf472b6);
    // Boots
    drawPixelRect(g, 16, 39, 6, 5, 0x6d28d9);
    drawPixelRect(g, 26, 39, 6, 5, 0x6d28d9);
    // Face
    drawPixelRect(g, 15, 11, 18, 12, 0xfef3c7);
    // Eyes
    drawPixelRect(g, 18, 15, 3, 4, 0x3b0764);
    drawPixelRect(g, 27, 15, 3, 4, 0x3b0764);
    // Witch/Academy Hat
    drawPixelRect(g, 9, 10, 30, 4, 0x7e22ce);
    drawPixelRect(g, 15, 3, 18, 8, 0x9333ea);
    drawPixelRect(g, 21, 5, 6, 4, 0xfde047);
    // Star Wand
    drawPixelRect(g, 37, 16, 3, 18, 0xa855f7);
    drawPixelRect(g, 35, 12, 7, 7, 0xfde047);
  });

  // 3. NPC Sprites
  const npcConfigs: Record<string, { hat: number; robe: number; hair: number }> = {
    'npc-knight': { hat: 0xf59e0b, robe: 0x0284c7, hair: 0x78350f },
    'npc-scholar': { hat: 0x0ea5e9, robe: 0x10b981, hair: 0x334155 },
    'npc-ranger': { hat: 0x16a34a, robe: 0x65a30d, hair: 0x92400e },
    'npc-elder': { hat: 0xfef08a, robe: 0x7c3aed, hair: 0xe2e8f0 },
    'npc-mage': { hat: 0x4f46e5, robe: 0x6366f1, hair: 0xfde047 },
    'npc-fairy': { hat: 0xf472b6, robe: 0xec4899, hair: 0xbae6fd }
  };

  Object.entries(npcConfigs).forEach(([key, palette]) => {
    generateTextureFromDrawer(scene, key, S, (g) => {
      drawPixelRect(g, 12, 40, 24, 5, 0x0f172a, 0.3);
      drawPixelRect(g, 14, 22, 20, 18, palette.robe);
      drawPixelRect(g, 15, 10, 18, 12, 0xfef3c7);
      drawPixelRect(g, 14, 7, 20, 5, palette.hair);
      drawPixelRect(g, 12, 4, 24, 5, palette.hat);
      drawPixelRect(g, 18, 14, 3, 4, 0x0f172a);
      drawPixelRect(g, 27, 14, 3, 4, 0x0f172a);
      if (key === 'npc-fairy') {
        drawPixelRect(g, 6, 20, 8, 12, 0xe0f2fe, 0.8);
        drawPixelRect(g, 34, 20, 8, 12, 0xe0f2fe, 0.8);
      }
    });
  });

  // 4. Treasure Chests
  generateTextureFromDrawer(scene, 'chest-closed', S, (g) => {
    drawPixelRect(g, 8, 38, 32, 5, 0x0f172a, 0.35);
    drawPixelRect(g, 8, 14, 32, 24, 0xb45309);
    drawPixelRect(g, 10, 16, 28, 8, 0xf59e0b);
    drawPixelRect(g, 8, 22, 32, 4, 0xfde047);
    drawPixelRect(g, 20, 20, 8, 10, 0xfef08a);
    drawPixelRect(g, 22, 24, 4, 4, 0x78350f);
  });

  generateTextureFromDrawer(scene, 'chest-open', S, (g) => {
    drawPixelRect(g, 8, 38, 32, 5, 0x0f172a, 0.25);
    drawPixelRect(g, 8, 10, 32, 10, 0x92400e);
    drawPixelRect(g, 8, 22, 32, 16, 0xb45309);
    drawPixelRect(g, 12, 18, 24, 6, 0xfde047);
    drawPixelRect(g, 18, 8, 4, 4, 0xfef08a);
    drawPixelRect(g, 26, 6, 4, 4, 0x38bdf8);
  });

  // 5. Monsters
  const monsterPalettes: Record<string, { body: number; belly: number; eyes: number; horn: number }> = {
    'monster-dino': { body: 0x22c55e, belly: 0xbbf7d0, eyes: 0x0f172a, horn: 0xfacc15 },
    'monster-triceratops': { body: 0xf97316, belly: 0xfed7aa, eyes: 0x0f172a, horn: 0xfef3c7 },
    'monster-trex': { body: 0xef4444, belly: 0xfecaca, eyes: 0xfef08a, horn: 0xfde047 },
    'monster-slime': { body: 0x38bdf8, belly: 0xbae6fd, eyes: 0x1e3a8a, horn: 0xffffff },
    'monster-phantom': { body: 0xa855f7, belly: 0xe9d5ff, eyes: 0xfef08a, horn: 0xf472b6 },
    'monster-golem': { body: 0x6366f1, belly: 0xc7d2fe, eyes: 0xf43f5e, horn: 0xfde047 },
    'monster-review': { body: 0xec4899, belly: 0xfce7f3, eyes: 0xfef08a, horn: 0x38bdf8 }
  };

  Object.entries(monsterPalettes).forEach(([key, pal]) => {
    generateTextureFromDrawer(scene, key, S, (g) => {
      drawPixelRect(g, 10, 40, 28, 5, 0x0f172a, 0.35);
      // Body
      drawPixelRect(g, 10, 14, 28, 25, pal.body);
      drawPixelRect(g, 14, 10, 20, 8, pal.body);
      // Belly
      drawPixelRect(g, 16, 24, 16, 12, pal.belly);
      // Horns / Crest
      drawPixelRect(g, 12, 6, 5, 6, pal.horn);
      drawPixelRect(g, 31, 6, 5, 6, pal.horn);
      // Eyes
      drawPixelRect(g, 15, 16, 5, 5, pal.eyes);
      drawPixelRect(g, 28, 16, 5, 5, pal.eyes);
      // Review Monster Book Aura
      if (key === 'monster-review') {
        drawPixelRect(g, 18, 2, 12, 6, 0xfde047);
      }
    });
  });
}
