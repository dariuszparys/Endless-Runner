import { GROUND_Y } from './config';

export interface Palette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  abyss: string;
  hill: string;
  hillHi: string;
  tree: string;
  treeHi: string;
  trunk: string;
  bush: string;
  cloud: string;
  ground: string;
  groundTop: string;
  groundHi: string;
  dirt: string;
  accent: string;
}

export interface BiomeDef {
  id: string;
  name: string;
  motif: 'hill' | 'fruit' | 'crystal' | 'spire';
  day: Palette;
  night: Palette;
}

export const BIOMES: BiomeDef[] = [
  {
    id: 'hills',
    name: 'MINT HILLS',
    motif: 'hill',
    day: {
      skyTop: '#8ec8f8',
      skyMid: '#d7f6ff',
      skyBottom: '#eafff6',
      abyss: '#0d3a28',
      hill: '#b7ebe0',
      hillHi: '#e7fff8',
      tree: '#2f9d55',
      treeHi: '#8ee0a8',
      trunk: '#1c6838',
      bush: '#237a44',
      cloud: '#ffffff',
      ground: '#1f8a4c',
      groundTop: '#63d98a',
      groundHi: '#e7ffef',
      dirt: '#146338',
      accent: '#ffd15c',
    },
    night: {
      skyTop: '#070b22',
      skyMid: '#142848',
      skyBottom: '#1a4558',
      abyss: '#050910',
      hill: '#1a4060',
      hillHi: '#8fd0d8',
      tree: '#0e3a48',
      treeHi: '#1d6a68',
      trunk: '#0a2830',
      bush: '#0c3040',
      cloud: '#d5e4ff',
      ground: '#123848',
      groundTop: '#3aa8a0',
      groundHi: '#d8fff8',
      dirt: '#0a2430',
      accent: '#9af0ff',
    },
  },
  {
    id: 'orchard',
    name: 'HONEY ORCHARD',
    motif: 'fruit',
    day: {
      skyTop: '#f2c27a',
      skyMid: '#ffe3b8',
      skyBottom: '#fff4e4',
      abyss: '#3a2410',
      hill: '#e7b487',
      hillHi: '#fff1dc',
      tree: '#d15a32',
      treeHi: '#f2a45a',
      trunk: '#6a3418',
      bush: '#d4843a',
      cloud: '#fffaf2',
      ground: '#c47838',
      groundTop: '#f0b060',
      groundHi: '#fff0d4',
      dirt: '#7a4020',
      accent: '#ffe08a',
    },
    night: {
      skyTop: '#140816',
      skyMid: '#3a1848',
      skyBottom: '#5a2868',
      abyss: '#12060e',
      hill: '#4a2858',
      hillHi: '#e0b0d8',
      tree: '#6a2060',
      treeHi: '#c06090',
      trunk: '#3a1028',
      bush: '#501840',
      cloud: '#f0d0f0',
      ground: '#4a1840',
      groundTop: '#c06088',
      groundHi: '#ffd0ea',
      dirt: '#2a0818',
      accent: '#ffb0d8',
    },
  },
  {
    id: 'tide',
    name: 'TIDEGLASS',
    motif: 'crystal',
    day: {
      skyTop: '#6fd0e8',
      skyMid: '#b8f4ff',
      skyBottom: '#e7fff8',
      abyss: '#063848',
      hill: '#7ed0d0',
      hillHi: '#f2fffe',
      tree: '#1a8a9a',
      treeHi: '#80e0e0',
      trunk: '#0e5060',
      bush: '#147888',
      cloud: '#ffffff',
      ground: '#148888',
      groundTop: '#5ad0c8',
      groundHi: '#e5fffb',
      dirt: '#0c5058',
      accent: '#fff2a0',
    },
    night: {
      skyTop: '#041018',
      skyMid: '#062838',
      skyBottom: '#084858',
      abyss: '#02080c',
      hill: '#083040',
      hillHi: '#80f0e0',
      tree: '#0a4050',
      treeHi: '#146878',
      trunk: '#062830',
      bush: '#083848',
      cloud: '#b0e0f0',
      ground: '#0a3848',
      groundTop: '#1a9088',
      groundHi: '#c8fff4',
      dirt: '#062028',
      accent: '#80fff0',
    },
  },
  {
    id: 'storm',
    name: 'VIOLET STORM',
    motif: 'spire',
    day: {
      skyTop: '#5a6088',
      skyMid: '#b080b8',
      skyBottom: '#f0d4cc',
      abyss: '#1a1028',
      hill: '#6a6088',
      hillHi: '#ffe8f4',
      tree: '#4a4878',
      treeHi: '#9088c0',
      trunk: '#2a2848',
      bush: '#3a3868',
      cloud: '#ffe8ff',
      ground: '#4a4068',
      groundTop: '#9080c0',
      groundHi: '#f4e8ff',
      dirt: '#2a2040',
      accent: '#ffe08a',
    },
    night: {
      skyTop: '#05040c',
      skyMid: '#160824',
      skyBottom: '#2a1048',
      abyss: '#040208',
      hill: '#180828',
      hillHi: '#c080ff',
      tree: '#200838',
      treeHi: '#602080',
      trunk: '#100418',
      bush: '#180428',
      cloud: '#e0d0ff',
      ground: '#1a0830',
      groundTop: '#8040c0',
      groundHi: '#f0d8ff',
      dirt: '#100418',
      accent: '#e0a0ff',
    },
  },
];

const TW = 960;
const TH = 540;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  draw(ctx);
  tex.refresh();
}

function sheet(
  scene: Phaser.Scene,
  key: string,
  frameW: number,
  frameH: number,
  count: number,
  draw: (ctx: CanvasRenderingContext2D, frame: number) => void,
): void {
  const c = document.createElement('canvas');
  c.width = frameW * count;
  c.height = frameH;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.translate(i * frameW, 0);
    draw(ctx, i);
    ctx.restore();
  }
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, c);
  if (!tex) return;
  for (let i = 0; i < count; i++) tex.add(i, 0, i * frameW, 0, frameW, frameH);
}

export function generateArt(scene: Phaser.Scene): void {
  for (const biome of BIOMES) {
    canvasTex(scene, `sky-${biome.id}-day`, TW, TH, (ctx) => drawSky(ctx, biome.day, false, biome.id));
    canvasTex(scene, `sky-${biome.id}-night`, TW, TH, (ctx) => drawSky(ctx, biome.night, true, biome.id));
    canvasTex(scene, `abyss-${biome.id}-day`, 32, 120, (ctx) => {
      ctx.fillStyle = biome.day.abyss;
      ctx.fillRect(0, 0, 32, 120);
    });
    canvasTex(scene, `abyss-${biome.id}-night`, 32, 120, (ctx) => {
      ctx.fillStyle = biome.night.abyss;
      ctx.fillRect(0, 0, 32, 120);
    });
    canvasTex(scene, `hills-${biome.id}-day`, TW, TH, (ctx) => drawHills(ctx, biome.day, biome.id, 1));
    canvasTex(scene, `hills-${biome.id}-night`, TW, TH, (ctx) => drawHills(ctx, biome.night, biome.id, 2));
    canvasTex(scene, `clouds-${biome.id}-day`, TW, TH, (ctx) => drawClouds(ctx, biome.day, biome.id, 3));
    canvasTex(scene, `clouds-${biome.id}-night`, TW, TH, (ctx) => drawClouds(ctx, biome.night, biome.id, 4));
    canvasTex(scene, `trees-${biome.id}-day`, TW, TH, (ctx) => drawTrees(ctx, biome, biome.day, 5));
    canvasTex(scene, `trees-${biome.id}-night`, TW, TH, (ctx) => drawTrees(ctx, biome, biome.night, 6));
    canvasTex(scene, `bush-${biome.id}-day`, TW, TH, (ctx) => drawBushes(ctx, biome.day, biome.id, 7));
    canvasTex(scene, `bush-${biome.id}-night`, TW, TH, (ctx) => drawBushes(ctx, biome.night, biome.id, 8));
    for (const side of ['day', 'night', 'both'] as const) {
      const pal = side === 'night' ? biome.night : biome.day;
      for (let v = 0; v < 3; v++) {
        canvasTex(scene, `ground-${biome.id}-${side}-${v}`, 48, 96, (ctx) =>
          drawGround(ctx, pal, side, v, 96),
        );
        canvasTex(scene, `plat-${biome.id}-${side}-${v}`, 48, 42, (ctx) =>
          drawGround(ctx, pal, side, v, 42),
        );
      }
    }
  }

  sheet(scene, 'runner', 64, 64, 10, drawRunner);
  sheet(scene, 'coin-day', 32, 32, 4, (ctx, frame) => drawCoin(ctx, frame, false));
  sheet(scene, 'coin-night', 32, 32, 4, (ctx, frame) => drawCoin(ctx, frame, true));
  canvasTex(scene, 'mine-both', 40, 40, (ctx) => drawBomb(ctx, '#d5dee6', '#f4fbff', '#ff9a3c'));
  canvasTex(scene, 'mine-day', 40, 40, (ctx) => drawBomb(ctx, '#e29a3a', '#fff0c4', '#ffd56a'));
  canvasTex(scene, 'mine-night', 40, 40, (ctx) => drawBomb(ctx, '#3a4c88', '#c9f6ff', '#7ef0ff'));
  canvasTex(scene, 'saw', 44, 44, drawSaw);
  canvasTex(scene, 'shell-day', 48, 48, (ctx) => drawShell(ctx, false));
  canvasTex(scene, 'shell-night', 48, 48, (ctx) => drawShell(ctx, true));
  canvasTex(scene, 'laser', 48, 340, drawLaser);
  canvasTex(scene, 'pad-day', 64, 28, (ctx) => drawPad(ctx, 'day'));
  canvasTex(scene, 'pad-night', 64, 28, (ctx) => drawPad(ctx, 'night'));
  canvasTex(scene, 'pad-both', 64, 28, (ctx) => drawPad(ctx, 'both'));
  sheet(scene, 'drone-day', 80, 56, 4, (ctx, frame) => drawDrone(ctx, frame, false));
  sheet(scene, 'drone-night', 80, 56, 4, (ctx, frame) => drawDrone(ctx, frame, true));
  canvasTex(scene, 'soft', 24, 24, (ctx) => {
    const g = ctx.createRadialGradient(12, 12, 1, 12, 12, 12);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 24, 24);
  });
  canvasTex(scene, 'glow', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
  canvasTex(scene, 'lines', TW, TH, (ctx) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const y = 30 + i * 36;
      ctx.beginPath();
      ctx.moveTo(20 + (i % 3) * 30, y);
      ctx.lineTo(180 + (i % 5) * 40, y);
      ctx.stroke();
    }
  });
  canvasTex(scene, 'vignette', TW, TH, (ctx) => {
    const g = ctx.createRadialGradient(TW / 2, TH / 2, 180, TW / 2, TH / 2, 560);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(4,8,16,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TW, TH);
  });
  sheet(scene, 'flower', 16, 16, 3, (ctx, frame) => {
    const colors = ['#ff8fab', '#ffe08a', '#ffffff'];
    ctx.fillStyle = '#2f7a40';
    ctx.fillRect(7, 8, 2, 7);
    ctx.fillStyle = colors[frame];
    ctx.beginPath();
    ctx.arc(8, 7, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff4c8';
    ctx.beginPath();
    ctx.arc(8, 7, 1.6, 0, Math.PI * 2);
    ctx.fill();
  });

  if (!scene.anims.exists('run')) {
    scene.anims.create({
      key: 'run',
      frames: scene.anims.generateFrameNumbers('runner', { start: 0, end: 5 }),
      frameRate: 12,
      repeat: -1,
    });
  }
}

function drawSky(ctx: CanvasRenderingContext2D, pal: Palette, night: boolean, id: string): void {
  const g = ctx.createLinearGradient(0, 0, 0, TH);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TW, TH);
  const rnd = mulberry32(hash(id) + (night ? 99 : 3));
  if (night) {
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.65})`;
      ctx.fillRect(rnd() * TW, rnd() * 280, rnd() > 0.85 ? 2 : 1, rnd() > 0.85 ? 2 : 1);
    }
    ctx.fillStyle = pal.hillHi;
    ctx.beginPath();
    ctx.arc(690, 92, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath();
    ctx.arc(704, 84, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(678, 84, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#fff4c8';
    ctx.beginPath();
    ctx.arc(760, 84, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(748, 74, 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx: CanvasRenderingContext2D, pal: Palette, id: string, salt: number): void {
  const rnd = mulberry32(hash(id) + salt * 17);
  const base = 430;
  for (let i = 0; i < 7; i++) {
    const x = (i / 7) * TW + rnd() * 40 - 20;
    const w = 150 + rnd() * 120;
    const h = 70 + rnd() * 80;
    blobHill(ctx, x, base, w, h, pal.hillHi);
    if (x < w) blobHill(ctx, x + TW, base, w, h, pal.hillHi);
    if (x > TW - w) blobHill(ctx, x - TW, base, w, h, pal.hillHi);
  }
  for (let i = 0; i < 6; i++) {
    const x = (i / 6) * TW + rnd() * 30;
    const w = 120 + rnd() * 90;
    const h = 50 + rnd() * 60;
    blobHill(ctx, x, base + 10, w, h, pal.hill);
    if (x < w) blobHill(ctx, x + TW, base + 10, w, h, pal.hill);
  }
}

function blobHill(
  ctx: CanvasRenderingContext2D,
  x: number,
  base: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w, 0, w * 2, base);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, base, w / 2, h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawClouds(ctx: CanvasRenderingContext2D, pal: Palette, id: string, salt: number): void {
  const rnd = mulberry32(hash(id) + salt * 31);
  for (let i = 0; i < 6; i++) {
    const x = rnd() * TW;
    const y = 40 + rnd() * 130;
    puff(ctx, x, y, 26 + rnd() * 30, pal.cloud);
    if (x < 80) puff(ctx, x + TW, y, 26, pal.cloud);
    if (x > TW - 80) puff(ctx, x - TW, y, 26, pal.cloud);
  }
}

function puff(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.6, y + 4, r * 0.7, r * 0.46, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.55, y + 6, r * 0.62, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawTrees(ctx: CanvasRenderingContext2D, biome: BiomeDef, pal: Palette, salt: number): void {
  const rnd = mulberry32(hash(biome.id) + salt * 13);
  const ground = GROUND_Y + 8;
  for (let i = 0; i < 8; i++) {
    const x = (i / 8) * TW + rnd() * 20;
    const h = 90 + rnd() * 70;
    plant(ctx, biome.motif, x, ground, h, pal, rnd);
    if (x < 70) plant(ctx, biome.motif, x + TW, ground, h, pal, rnd);
    if (x > TW - 70) plant(ctx, biome.motif, x - TW, ground, h, pal, rnd);
  }
}

function plant(
  ctx: CanvasRenderingContext2D,
  motif: BiomeDef['motif'],
  x: number,
  ground: number,
  h: number,
  pal: Palette,
  rnd: () => number,
): void {
  if (motif === 'crystal') {
    ctx.fillStyle = pal.tree;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.lineTo(x + 16, ground - h);
    ctx.lineTo(x + 32, ground);
    ctx.fill();
    ctx.fillStyle = pal.treeHi;
    ctx.beginPath();
    ctx.moveTo(x + 16, ground - h);
    ctx.lineTo(x + 22, ground - h * 0.45);
    ctx.lineTo(x + 10, ground - h * 0.45);
    ctx.fill();
    return;
  }
  if (motif === 'spire') {
    ctx.fillStyle = pal.trunk;
    ctx.fillRect(x, ground - h, 10, h);
    ctx.fillStyle = pal.treeHi;
    ctx.beginPath();
    ctx.moveTo(x - 8, ground - h + 16);
    ctx.lineTo(x + 5, ground - h - 18);
    ctx.lineTo(x + 18, ground - h + 16);
    ctx.fill();
    return;
  }
  ctx.fillStyle = pal.trunk;
  ctx.fillRect(x - 5, ground - h * 0.42, 10, h * 0.42);
  ctx.fillStyle = pal.tree;
  ctx.beginPath();
  ctx.arc(x, ground - h * 0.58, h * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.treeHi;
  ctx.beginPath();
  ctx.arc(x - h * 0.1, ground - h * 0.68, h * 0.18, 0, Math.PI * 2);
  ctx.fill();
  if (motif === 'fruit') {
    ctx.fillStyle = pal.accent;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x - 10 + i * 10, ground - h * 0.5 - (i % 2) * 8, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  void rnd;
}

function drawBushes(ctx: CanvasRenderingContext2D, pal: Palette, id: string, salt: number): void {
  const rnd = mulberry32(hash(id) + salt * 19);
  const ground = GROUND_Y + 4;
  for (let i = 0; i < 10; i++) {
    const x = (i / 10) * TW;
    const r = 18 + rnd() * 16;
    ctx.fillStyle = pal.bush;
    ctx.beginPath();
    ctx.ellipse(x, ground, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    if (x < r) {
      ctx.beginPath();
      ctx.ellipse(x + TW, ground, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  pal: Palette,
  side: 'day' | 'night' | 'both',
  variant: number,
  height: number,
): void {
  ctx.fillStyle = pal.dirt;
  ctx.fillRect(0, 14, 48, height - 14);
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, 8, 48, 18);
  ctx.fillStyle = pal.groundTop;
  ctx.fillRect(0, 0, 48, 12);
  ctx.fillStyle = pal.groundHi;
  ctx.fillRect(0, 0, 48, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 3; i++) {
    const x = 6 + ((variant * 13 + i * 11) % 34);
    const y = 28 + ((variant * 7 + i * 9) % Math.max(8, height - 36));
    ctx.fillRect(x, y, 6, 3);
  }
  if (side === 'day') {
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(36, 7, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (side === 'night') {
    ctx.fillStyle = pal.groundHi;
    ctx.beginPath();
    ctx.arc(36, 7, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.groundTop;
    ctx.beginPath();
    ctx.arc(38, 6, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(8, 6, 32, 2);
  }
  if (height > 50) {
    ctx.fillStyle = pal.groundTop;
    ctx.fillRect(4 + variant * 4, 0, 2, 8);
    ctx.fillRect(18, 0, 3, 10);
    ctx.fillRect(30 - variant, 0, 2, 7);
  }
}

function drawRunner(ctx: CanvasRenderingContext2D, frame: number): void {
  const pose = frame < 6 ? 'run' : frame === 6 ? 'jump' : frame === 7 ? 'fall' : frame === 8 ? 'slide' : 'land';
  const cycle = frame % 6;
  const bob = pose === 'run' ? Math.sin((cycle / 6) * Math.PI * 2) * 1.5 : pose === 'jump' ? -3 : 0;
  const stride = pose === 'run' ? Math.sin((cycle / 6) * Math.PI * 2) : pose === 'jump' ? 0.35 : 0;
  const cx = 32;
  const footY = 58 + (pose === 'slide' ? 2 : 0);
  const squash = pose === 'slide' || pose === 'land' ? 1.18 : pose === 'jump' ? 0.9 : 1;
  const stretch = pose === 'slide' || pose === 'land' ? 0.78 : pose === 'jump' ? 1.12 : 1;
  const rx = 16 * squash;
  const ry = 15 * stretch;
  const bodyY = footY - 20 * stretch + bob;

  ctx.fillStyle = 'rgba(8,20,16,0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, 60, pose === 'jump' ? 8 : 12, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const scarf = Math.sin(cycle + (pose === 'jump' ? 1 : 0)) * 4;
  ctx.strokeStyle = '#ffe08a';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - rx + 4, bodyY + 2);
  ctx.quadraticCurveTo(cx - rx - 12, bodyY + 8 + scarf, cx - rx - 18, bodyY - scarf);
  ctx.stroke();

  foot(ctx, cx - 8, footY, -stride);
  foot(ctx, cx + 7, footY, stride);

  const g = ctx.createRadialGradient(cx - 5, bodyY - 6, 2, cx, bodyY, rx + 2);
  g.addColorStop(0, '#f4fffb');
  g.addColorStop(0.42, '#7eebcf');
  g.addColorStop(1, '#2fbfa4');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, bodyY, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#143028';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(cx, bodyY + ry * 0.28, rx * 0.52, ry * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(cx - 6, bodyY - 5, 3.2, 2.2, -0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2f9d4a';
  ctx.beginPath();
  ctx.ellipse(cx + 1, bodyY - ry - 1, 4.2, 7.2, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1d6b32';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, bodyY - ry + 2);
  ctx.lineTo(cx + 3, bodyY - ry - 6);
  ctx.stroke();

  ctx.fillStyle = '#143028';
  const blink = pose === 'run' && cycle === 3;
  if (blink) {
    ctx.strokeStyle = '#143028';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 9, bodyY - 1);
    ctx.lineTo(cx - 4, bodyY - 1);
    ctx.moveTo(cx + 4, bodyY - 1);
    ctx.lineTo(cx + 9, bodyY - 1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx - 6, bodyY - 1, 1.7, 0, Math.PI * 2);
    ctx.arc(cx + 6, bodyY - 1, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#143028';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, bodyY + 2, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,140,0.4)';
  ctx.beginPath();
  ctx.ellipse(cx - 11, bodyY + 3, 2.3, 1.4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 11, bodyY + 3, 2.3, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function foot(ctx: CanvasRenderingContext2D, x: number, y: number, stride: number): void {
  ctx.fillStyle = '#143028';
  ctx.beginPath();
  ctx.ellipse(x + stride * 4, y, 5.5, 2.6, stride * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7eebcf';
  ctx.beginPath();
  ctx.ellipse(x + stride * 3, y - 1, 3.4, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCoin(ctx: CanvasRenderingContext2D, frame: number, night: boolean): void {
  const rim = night ? '#d8fbff' : '#ffe9a6';
  const mid = night ? '#7ee7f2' : '#ffc14d';
  const deep = night ? '#2f8fbf' : '#e0891d';
  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.arc(16, 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mid;
  ctx.beginPath();
  ctx.arc(16, 16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(12 + (frame % 2), 12, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(16, 16, 12, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBomb(ctx: CanvasRenderingContext2D, body: string, shine: string, spark: string): void {
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(18, 4, 3, 8);
  ctx.fillStyle = spark;
  ctx.beginPath();
  ctx.arc(20, 4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(20, 23, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.ellipse(15, 18, 4, 3, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(12,20,28,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(20, 23, 14, 0, Math.PI * 2);
  ctx.stroke();
}

function drawShell(ctx: CanvasRenderingContext2D, night: boolean): void {
  const rim = night ? '#d8fbff' : '#fff3c4';
  const band = night ? '#3ec8e0' : '#ffb03a';
  const core = night ? '#9af6ff' : '#ffe08a';
  ctx.strokeStyle = band;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(24, 24, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(24, 24, 15, -0.9, 1.15);
  ctx.stroke();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(24, 6);
  ctx.lineTo(27, 11);
  ctx.lineTo(24, 16);
  ctx.lineTo(21, 11);
  ctx.closePath();
  ctx.fill();
}

function drawSaw(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#d8dee8';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const b = a + Math.PI / 10;
    ctx.lineTo(22 + Math.cos(a) * 20, 22 + Math.sin(a) * 20);
    ctx.lineTo(22 + Math.cos(b) * 13, 22 + Math.sin(b) * 13);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb15a';
  ctx.beginPath();
  ctx.arc(22, 22, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#243040';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(22, 22, 5, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPad(ctx: CanvasRenderingContext2D, world: 'day' | 'night' | 'both'): void {
  const rim = world === 'night' ? '#d8fbff' : world === 'day' ? '#fff1c4' : '#f4f7fb';
  const mid = world === 'night' ? '#3ec8e0' : world === 'day' ? '#ffb03a' : '#c5d0dc';
  const deep = world === 'night' ? '#163a68' : world === 'day' ? '#a85a12' : '#5a6878';
  const glow = world === 'night' ? 'rgba(122,240,255,0.55)' : world === 'day' ? 'rgba(255,208,90,0.55)' : 'rgba(255,255,255,0.5)';
  const ink = world === 'night' ? '#061828' : world === 'day' ? '#3a220c' : '#1a2430';

  ctx.fillStyle = 'rgba(6,12,20,0.28)';
  ctx.beginPath();
  ctx.ellipse(32, 24, 26, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(32, 18, 28, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.ellipse(32, 17, 26, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mid;
  ctx.beginPath();
  ctx.ellipse(32, 15.5, 22, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(32, 15.5, 22, 6.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(32, 17, 26, 8.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.moveTo(32, 6);
  ctx.lineTo(39, 14);
  ctx.lineTo(35, 14);
  ctx.lineTo(35, 18);
  ctx.lineTo(29, 18);
  ctx.lineTo(29, 14);
  ctx.lineTo(25, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(24, 13, 4.2, 1.6, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawLaser(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, 0, 48, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 48, 340);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillRect(22, 0, 4, 340);
}

function drawDrone(ctx: CanvasRenderingContext2D, frame: number, night: boolean): void {
  const cx = 40;
  const cy = 26;
  const spin = frame * (Math.PI / 2);
  const outline = night ? '#061018' : '#3a220c';
  const wing = night ? '#16345c' : '#e5922e';
  const wingHi = night ? '#7ef0ff' : '#ffe7a4';
  const hull = night ? '#1c3c78' : '#ffb03a';
  const hullDeep = night ? '#0c1838' : '#c46a18';
  const eye = night ? '#f4fdff' : '#fff8e4';
  const pupil = night ? '#062838' : '#5a3010';
  const rotor = night ? '#bff8ff' : '#fff3c0';

  ctx.fillStyle = 'rgba(6,12,20,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, 50, 22, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (night) {
    // Swept-up chevrons. The tips sit high so the night drone reads as a sharp wedge, not a sun-bug.
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(34, 24);
    ctx.lineTo(8, 12);
    ctx.lineTo(16, 30);
    ctx.lineTo(30, 32);
    ctx.closePath();
    ctx.moveTo(46, 24);
    ctx.lineTo(72, 12);
    ctx.lineTo(64, 30);
    ctx.lineTo(50, 32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = wingHi;
    ctx.beginPath();
    ctx.moveTo(32, 22);
    ctx.lineTo(14, 14);
    ctx.lineTo(18, 20);
    ctx.closePath();
    ctx.moveTo(48, 22);
    ctx.lineTo(66, 14);
    ctx.lineTo(62, 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hullDeep;
    ctx.beginPath();
    ctx.moveTo(cx, 10);
    ctx.lineTo(54, 26);
    ctx.lineTo(cx, 42);
    ctx.lineTo(26, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(cx, 14);
    ctx.lineTo(50, 26);
    ctx.lineTo(cx, 38);
    ctx.lineTo(30, 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else {
    // Drooping round wings. Day is a wide sun-beetle; the silhouette stays low and soft.
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.ellipse(20, 32, 16, 8, -0.55, 0, Math.PI * 2);
    ctx.ellipse(60, 32, 16, 8, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = wingHi;
    ctx.beginPath();
    ctx.ellipse(18, 29, 8, 3.2, -0.55, 0, Math.PI * 2);
    ctx.ellipse(62, 29, 8, 3.2, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(20, 32, 16, 8, -0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(60, 32, 16, 8, 0.55, 0, Math.PI * 2);
    ctx.stroke();

    const body = ctx.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, 14);
    body.addColorStop(0, '#fff1c4');
    body.addColorStop(0.45, hull);
    body.addColorStop(1, hullDeep);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  ctx.strokeStyle = rotor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, night ? 15 : 16, spin, spin + 1.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, night ? 15 : 16, spin + Math.PI, spin + Math.PI + 1.15);
  ctx.stroke();

  const blink = frame === 2 ? 1.6 : 2.6;
  ctx.fillStyle = eye;
  if (night) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 5.5, blink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pupil;
    ctx.fillRect(cx - 3.2, cy - 0.4, 6.4, 2.2);
    ctx.fillStyle = wingHi;
    ctx.fillRect(cx - 4.5, cy + 6, 9, 2);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 1, blink + 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pupil;
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lens glint hops around the rotor so the hover reads as a loop, not a new pose.
  ctx.fillStyle = rotor;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(spin) * 15, cy + Math.sin(spin) * (night ? 12 : 10), 1.7, 0, Math.PI * 2);
  ctx.fill();
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
