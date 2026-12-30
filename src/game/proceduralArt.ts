import Phaser from 'phaser';
import { GirlWardrobeState } from '../types/game';
import { buildGirlCharacterSvg, DollPose } from './girlDollSvg';

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  draw(ctx, w, h);
  ctx.restore();
  tex.refresh();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function drawDinoMonster(
  ctx: CanvasRenderingContext2D,
  opts: {
    body: string;
    shade: string;
    belly: string;
    horn: string;
    eye: string;
    outline: string;
    isTriceratops?: boolean;
    isTrex?: boolean;
  }
) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(72, 122, 44, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tail
  ctx.fillStyle = opts.shade;
  ctx.strokeStyle = opts.outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(36, 86);
  ctx.quadraticCurveTo(10, 82, 12, 56);
  ctx.quadraticCurveTo(22, 98, 44, 102);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Back spikes
  if (!opts.isTriceratops) {
    const spikePts = [
      [42, 58],
      [34, 72],
      [30, 86]
    ];
    ctx.fillStyle = opts.horn;
    spikePts.forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 12, sy - 8);
      ctx.lineTo(sx - 2, sy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  // Legs
  ctx.fillStyle = opts.shade;
  drawRoundedRect(ctx, 44, 100, 18, 22, 8);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, 78, 100, 18, 22, 8);
  ctx.fill();
  ctx.stroke();

  // Body
  const bodyGrad = ctx.createRadialGradient(66, 78, 8, 72, 84, 42);
  bodyGrad.addColorStop(0, opts.body);
  bodyGrad.addColorStop(1, opts.shade);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(70, 84, 34, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Belly patch
  ctx.fillStyle = opts.belly;
  ctx.beginPath();
  ctx.ellipse(74, 89, 20, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Triceratops Frill
  if (opts.isTriceratops) {
    ctx.fillStyle = opts.shade;
    ctx.beginPath();
    ctx.arc(62, 48, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = opts.horn;
    ctx.beginPath();
    ctx.arc(62, 48, 21, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  const headR = opts.isTrex ? 30 : 26;
  ctx.fillStyle = opts.body;
  ctx.beginPath();
  ctx.ellipse(82, 48, headR + 4, headR, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Horns / Boss crown
  if (opts.isTriceratops) {
    ctx.fillStyle = opts.horn;
    ctx.beginPath();
    ctx.moveTo(96, 36);
    ctx.lineTo(124, 20);
    ctx.lineTo(104, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(104, 52);
    ctx.lineTo(126, 46);
    ctx.lineTo(104, 60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (opts.isTrex) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(68, 20);
    ctx.lineTo(74, 6);
    ctx.lineTo(82, 16);
    ctx.lineTo(90, 4);
    ctx.lineTo(96, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Expressive Eyes
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(76, 44, 7.5, 0, Math.PI * 2);
  ctx.arc(96, 44, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = opts.eye;
  ctx.beginPath();
  ctx.arc(78, 44, 4.5, 0, Math.PI * 2);
  ctx.arc(98, 44, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(76, 42, 1.8, 0, Math.PI * 2);
  ctx.arc(96, 42, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Grin + tiny fangs
  ctx.strokeStyle = opts.outline;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(88, 56, 12, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(82, 66);
  ctx.lineTo(85, 72);
  ctx.lineTo(88, 66);
  ctx.moveTo(93, 65);
  ctx.lineTo(96, 71);
  ctx.lineTo(99, 65);
  ctx.fill();
}

export function ensureHighResVectorTextures(scene: Phaser.Scene): void {
  // 1. Treasure Chests (HD Smooth Cartoon)
  createCanvasTexture(scene, 'chest-closed', 128, 128, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(64, 106, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chest base
    const woodGrad = ctx.createLinearGradient(20, 44, 108, 102);
    woodGrad.addColorStop(0, '#d97706');
    woodGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 22, 54, 84, 48, 12);
    ctx.fill();
    ctx.stroke();

    // Chest curved lid
    const lidGrad = ctx.createLinearGradient(20, 26, 20, 62);
    lidGrad.addColorStop(0, '#fbbf24');
    lidGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = lidGrad;
    drawRoundedRect(ctx, 20, 30, 88, 34, 16);
    ctx.fill();
    ctx.stroke();

    // Gold trim bands
    ctx.fillStyle = '#fde047';
    drawRoundedRect(ctx, 30, 30, 12, 72, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 86, 30, 12, 72, 4);
    ctx.fill();
    ctx.stroke();

    // Center gold clasp
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, 54, 52, 20, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(64, 63, 4, 0, Math.PI * 2);
    ctx.fill();

    // Shine
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    drawRoundedRect(ctx, 28, 35, 72, 7, 3.5);
    ctx.fill();
  });

  createCanvasTexture(scene, 'chest-open', 128, 128, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(64, 106, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Open Lid behind
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 22, 20, 84, 34, 14);
    ctx.fill();
    ctx.stroke();

    // Inner glow
    const glow = ctx.createRadialGradient(64, 54, 4, 64, 54, 40);
    glow.addColorStop(0, '#fef08a');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(64, 54, 40, 0, Math.PI * 2);
    ctx.fill();

    // Gems inside
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(52, 54, 9, 0, Math.PI * 2);
    ctx.arc(76, 54, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(64, 38);
    ctx.lineTo(74, 52);
    ctx.lineTo(64, 64);
    ctx.lineTo(54, 52);
    ctx.closePath();
    ctx.fill();

    // Chest lower box
    ctx.fillStyle = '#b45309';
    drawRoundedRect(ctx, 22, 56, 84, 46, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    drawRoundedRect(ctx, 30, 56, 12, 46, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 86, 56, 12, 46, 4);
    ctx.fill();
    ctx.stroke();
  });

  // 2. Dinosaurs & Fantasy Monsters (144x144 Crisp Cartoon)
  createCanvasTexture(scene, 'monster-dino', 144, 144, (ctx) =>
    drawDinoMonster(ctx, {
      body: '#4ade80',
      shade: '#16a34a',
      belly: '#dcfce7',
      horn: '#facc15',
      eye: '#052e16',
      outline: '#064e3b'
    })
  );

  createCanvasTexture(scene, 'monster-raptor-minion', 144, 144, (ctx) =>
    drawDinoMonster(ctx, {
      body: '#2dd4bf',
      shade: '#0d9488',
      belly: '#ccfbf1',
      horn: '#fb923c',
      eye: '#0f172a',
      outline: '#134e4a'
    })
  );

  createCanvasTexture(scene, 'monster-triceratops', 144, 144, (ctx) =>
    drawDinoMonster(ctx, {
      body: '#fb923c',
      shade: '#ea580c',
      belly: '#ffedd5',
      horn: '#fef3c7',
      eye: '#431407',
      outline: '#7c2d12',
      isTriceratops: true
    })
  );

  createCanvasTexture(scene, 'monster-trex', 144, 144, (ctx) =>
    drawDinoMonster(ctx, {
      body: '#f43f5e',
      shade: '#be123c',
      belly: '#ffe4e6',
      horn: '#fde047',
      eye: '#0f172a',
      outline: '#4c0519',
      isTrex: true
    })
  );

  // Cute Glossy Slime
  createCanvasTexture(scene, 'monster-slime', 144, 144, (ctx) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(72, 118, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(58, 56, 8, 72, 78, 52);
    grad.addColorStop(0, '#bae6fd');
    grad.addColorStop(0.55, '#38bdf8');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#075985';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, 92);
    ctx.bezierCurveTo(22, 42, 54, 30, 72, 30);
    ctx.bezierCurveTo(92, 30, 122, 42, 120, 92);
    ctx.quadraticCurveTo(120, 116, 72, 116);
    ctx.quadraticCurveTo(24, 116, 24, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gloss shine
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(52, 50, 12, 6, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Eyes & blush
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(54, 76, 6.5, 0, Math.PI * 2);
    ctx.arc(90, 76, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(52, 74, 2.4, 0, Math.PI * 2);
    ctx.arc(88, 74, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.beginPath();
    ctx.ellipse(42, 86, 7, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(102, 86, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(72, 84, 7, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  });

  // Geometric Diamond Phantom
  createCanvasTexture(scene, 'monster-phantom', 144, 144, (ctx) => {
    ctx.fillStyle = 'rgba(49, 46, 129, 0.25)';
    ctx.beginPath();
    ctx.ellipse(72, 122, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(34, 24, 110, 114);
    grad.addColorStop(0, '#e879f9');
    grad.addColorStop(0.5, '#a855f7');
    grad.addColorStop(1, '#581c87');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#3b0764';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(72, 20);
    ctx.quadraticCurveTo(116, 48, 110, 94);
    ctx.lineTo(94, 84);
    ctx.lineTo(72, 108);
    ctx.lineTo(50, 84);
    ctx.lineTo(34, 94);
    ctx.quadraticCurveTo(28, 48, 72, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floating Diamond Crystal on forehead
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(72, 30);
    ctx.lineTo(80, 42);
    ctx.lineTo(72, 54);
    ctx.lineTo(64, 42);
    ctx.closePath();
    ctx.fill();

    // Glowing Eyes
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(56, 68, 7, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(88, 68, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Arcane Crystal Golem
  createCanvasTexture(scene, 'monster-golem', 144, 144, (ctx) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.ellipse(72, 122, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    // Arms
    ctx.fillStyle = '#6366f1';
    drawRoundedRect(ctx, 18, 56, 22, 44, 10);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 104, 56, 22, 44, 10);
    ctx.fill();
    ctx.stroke();

    // Body
    const gGrad = ctx.createLinearGradient(34, 24, 110, 114);
    gGrad.addColorStop(0, '#818cf8');
    gGrad.addColorStop(1, '#3730a3');
    ctx.fillStyle = gGrad;
    drawRoundedRect(ctx, 36, 28, 72, 82, 18);
    ctx.fill();
    ctx.stroke();

    // Glowing crystal core
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(72, 68);
    ctx.lineTo(86, 84);
    ctx.lineTo(72, 100);
    ctx.lineTo(58, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Visor Eyes
    ctx.fillStyle = '#1e1b4b';
    drawRoundedRect(ctx, 46, 44, 52, 18, 8);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(60, 53, 5, 0, Math.PI * 2);
    ctx.arc(84, 53, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Enchanted Floating Tome (Review Guardian)
  createCanvasTexture(scene, 'monster-review', 144, 144, (ctx) => {
    ctx.fillStyle = 'rgba(131, 24, 67, 0.28)';
    ctx.beginPath();
    ctx.ellipse(72, 120, 38, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wings
    ctx.fillStyle = '#fbcfe8';
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(36, 60);
    ctx.quadraticCurveTo(6, 36, 16, 74);
    ctx.quadraticCurveTo(22, 88, 38, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(108, 60);
    ctx.quadraticCurveTo(138, 36, 128, 74);
    ctx.quadraticCurveTo(122, 88, 106, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Book Cover
    const bGrad = ctx.createLinearGradient(34, 32, 110, 106);
    bGrad.addColorStop(0, '#f43f5e');
    bGrad.addColorStop(1, '#9d174d');
    ctx.fillStyle = bGrad;
    drawRoundedRect(ctx, 36, 34, 72, 74, 12);
    ctx.fill();
    ctx.stroke();

    // Pages edge
    ctx.fillStyle = '#fefce8';
    drawRoundedRect(ctx, 42, 42, 60, 58, 8);
    ctx.fill();
    ctx.stroke();

    // Star emblem & cute eyes
    ctx.fillStyle = '#facc15';
    drawStar(ctx, 72, 62, 5, 14, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4c0519';
    ctx.beginPath();
    ctx.arc(60, 84, 4, 0, Math.PI * 2);
    ctx.arc(84, 84, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. Boy's Handheld Blaster Weapons (96x48)
  const weaponSpecs: Record<string, { body: string; glow: string; tip: string }> = {
    'weapon-spark': { body: '#0284c7', glow: '#38bdf8', tip: '#e0f2fe' },
    'weapon-twin-flame': { body: '#ea580c', glow: '#fb923c', tip: '#fef08a' },
    'weapon-triple-spread': { body: '#059669', glow: '#34d399', tip: '#bbf7d0' },
    'weapon-thunder-nova': { body: '#7c3aed', glow: '#facc15', tip: '#fef08a' }
  };

  Object.entries(weaponSpecs).forEach(([key, spec]) => {
    createCanvasTexture(scene, key, 96, 48, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      // Barrel & stock
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, 10, 14, 62, 20, 7);
      ctx.fill();
      ctx.stroke();
      // Accent core
      ctx.fillStyle = spec.body;
      drawRoundedRect(ctx, 18, 10, 44, 16, 6);
      ctx.fill();
      ctx.stroke();
      // Glowing muzzle
      ctx.fillStyle = spec.glow;
      drawRoundedRect(ctx, 56, 12, 24, 16, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.tip;
      ctx.beginPath();
      ctx.arc(76, 20, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // 4. Boy's Projectiles + Enemy Spit + Pickups (64x64)
  createCanvasTexture(scene, 'proj-spark', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 26);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, '#38bdf8');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(34, 32, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  createCanvasTexture(scene, 'proj-twin-flame', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(34, 32, 4, 32, 32, 28);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.45, '#f97316');
    g.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(35, 32, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  createCanvasTexture(scene, 'proj-triple-spread', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(34, 32, 4, 32, 32, 26);
    g.addColorStop(0, '#d1fae5');
    g.addColorStop(0.5, '#10b981');
    g.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ecfdf5';
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, 32);
    ctx.lineTo(22, 22);
    ctx.lineTo(28, 32);
    ctx.lineTo(22, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  createCanvasTexture(scene, 'proj-thunder-nova', 72, 72, (ctx) => {
    const g = ctx.createRadialGradient(36, 36, 4, 36, 36, 32);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, '#fde047');
    g.addColorStop(0.7, '#a855f7');
    g.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(36, 36, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    drawStar(ctx, 36, 36, 4, 16, 6);
    ctx.fill();
  });

  createCanvasTexture(scene, 'proj-enemy', 48, 48, (ctx) => {
    const g = ctx.createRadialGradient(24, 24, 3, 24, 24, 20);
    g.addColorStop(0, '#fecdd3');
    g.addColorStop(0.5, '#f43f5e');
    g.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(24, 24, 20, 0, Math.PI * 2);
    ctx.fill();
  });

  // Crystal drop pickup
  createCanvasTexture(scene, 'pickup-crystal', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 26);
    g.addColorStop(0, '#bae6fd');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(32, 10);
    ctx.lineTo(48, 30);
    ctx.lineTo(32, 54);
    ctx.lineTo(16, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(32, 14);
    ctx.lineTo(42, 30);
    ctx.lineTo(32, 46);
    ctx.closePath();
    ctx.fill();
  });

  // Starlight flower crystal prop (for Star Academy tile 4)
  createCanvasTexture(scene, 'star-flower-crystal', 64, 64, (ctx) => {
    const glow = ctx.createRadialGradient(32, 32, 2, 32, 32, 26);
    glow.addColorStop(0, 'rgba(232, 121, 249, 0.55)');
    glow.addColorStop(1, 'rgba(232, 121, 249, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4c1d95';
    ctx.lineWidth = 2.5;
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.moveTo(32, 12);
    ctx.lineTo(42, 34);
    ctx.lineTo(32, 46);
    ctx.lineTo(22, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(19, 26);
    ctx.lineTo(27, 40);
    ctx.lineTo(16, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
}

export async function syncGirlDollPhaserTextures(
  scene: Phaser.Scene,
  wardrobe: GirlWardrobeState
): Promise<void> {
  const poses: DollPose[] = ['idle', 'walkA', 'walkB', 'cheer'];
  await Promise.all(
    poses.map(
      (pose) =>
        new Promise<void>((resolve) => {
          const key = `girl-hero-${pose}`;
          const svg = buildGirlCharacterSvg(wardrobe, pose, 160, 196);
          const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
          const img = new Image();
          img.onload = () => {
            if (!scene.sys || !scene.sys.isActive()) {
              resolve();
              return;
            }
            let canvasTex = scene.textures.exists(key)
              ? (scene.textures.get(key) as Phaser.Textures.CanvasTexture)
              : null;
            if (!canvasTex || !canvasTex.getContext) {
              canvasTex = scene.textures.createCanvas(key, 160, 196);
            }
            if (canvasTex) {
              const ctx = canvasTex.getContext();
              ctx.clearRect(0, 0, 160, 196);
              ctx.drawImage(img, 0, 0, 160, 196);
              canvasTex.refresh();
            }
            resolve();
          };
          img.onerror = () => resolve();
          img.src = encoded;
        })
    )
  );
}
