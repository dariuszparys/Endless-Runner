import type { WorldId } from './config';

export type PieceKind = 'coin' | 'mine' | 'saw' | 'laser' | 'bob' | 'drop' | 'shield' | 'drone' | 'pad';

export interface FloorSeg {
  x: number;
  w: number;
  world: WorldId;
  lift: number;
}

export interface Piece {
  kind: PieceKind;
  x: number;
  lift: number;
  world: WorldId;
}

export interface Chunk {
  id: string;
  w: number;
  minTier: number;
  maxTier: number;
  relief?: boolean;
  tutorial?: boolean;
  hint?: string;
  floors: FloorSeg[];
  pieces: Piece[];
}

const both = (x: number, w: number, lift = 0): FloorSeg => ({ x, w, world: 'both', lift });

export const CHUNKS: Chunk[] = [
  {
    id: 'intro',
    w: 40,
    minTier: 0,
    maxTier: 4,
    tutorial: true,
    hint: 'SPACE jumps. Coins love a full hop.',
    floors: [both(0, 40)],
    pieces: [
      { kind: 'coin', x: 16, lift: 78, world: 'both' },
      { kind: 'coin', x: 17.4, lift: 124, world: 'both' },
      { kind: 'coin', x: 18.8, lift: 156, world: 'both' },
      { kind: 'coin', x: 20.2, lift: 124, world: 'both' },
      { kind: 'coin', x: 21.6, lift: 78, world: 'both' },
      { kind: 'mine', x: 28, lift: 20, world: 'both' },
      { kind: 'coin', x: 32, lift: 110, world: 'both' },
      { kind: 'coin', x: 33.4, lift: 150, world: 'both' },
      { kind: 'coin', x: 34.8, lift: 110, world: 'both' },
    ],
  },
  {
    id: 'slide',
    w: 26,
    minTier: 0,
    maxTier: 4,
    tutorial: true,
    hint: 'DOWN slides under saws. The coin is in the crouch.',
    floors: [both(0, 26)],
    pieces: [
      { kind: 'saw', x: 13, lift: 50, world: 'both' },
      { kind: 'coin', x: 13, lift: 22, world: 'both' },
      { kind: 'saw', x: 18.5, lift: 50, world: 'both' },
      { kind: 'coin', x: 18.5, lift: 22, world: 'both' },
      { kind: 'coin', x: 22.5, lift: 100, world: 'both' },
    ],
  },
  {
    id: 'phase',
    w: 42,
    minTier: 0,
    maxTier: 4,
    tutorial: true,
    hint: 'SHIFT phases worlds. Gold gates are day. Cyan gates are night.',
    floors: [both(0, 42)],
    pieces: [
      { kind: 'coin', x: 4, lift: 90, world: 'both' },
      { kind: 'coin', x: 6, lift: 90, world: 'night' },
      { kind: 'laser', x: 18, lift: 0, world: 'day' },
      { kind: 'coin', x: 18, lift: 200, world: 'night' },
      { kind: 'coin', x: 21, lift: 110, world: 'night' },
      { kind: 'laser', x: 26, lift: 0, world: 'day' },
      { kind: 'coin', x: 26, lift: 200, world: 'night' },
      { kind: 'mine', x: 34, lift: 20, world: 'night' },
    ],
  },
  {
    id: 'nightbridge',
    w: 28,
    minTier: 0,
    maxTier: 4,
    tutorial: true,
    hint: 'Faint floors are real only in their own world.',
    floors: [both(0, 12), { x: 12, w: 10, world: 'night', lift: 0 }, both(22, 6)],
    pieces: [
      { kind: 'coin', x: 14, lift: 80, world: 'night' },
      { kind: 'coin', x: 16.2, lift: 120, world: 'night' },
      { kind: 'coin', x: 18.4, lift: 80, world: 'night' },
    ],
  },
  {
    id: 'daybridge',
    w: 28,
    minTier: 0,
    maxTier: 4,
    tutorial: true,
    hint: 'SHIFT back. Your echo keeps running in the world you left.',
    floors: [both(0, 14), { x: 14, w: 8, world: 'day', lift: 0 }, both(22, 6)],
    pieces: [
      { kind: 'coin', x: 16, lift: 86, world: 'day' },
      { kind: 'coin', x: 18, lift: 130, world: 'day' },
      { kind: 'coin', x: 20, lift: 86, world: 'day' },
    ],
  },
  {
    id: 'shell',
    w: 36,
    minTier: 0,
    maxTier: 4,
    tutorial: true,
    hint: 'A SHELL lives in one world. Phase in, then smash.',
    floors: [both(0, 36)],
    pieces: [
      { kind: 'coin', x: 7, lift: 90, world: 'both' },
      { kind: 'shield', x: 12, lift: 100, world: 'night' },
      { kind: 'laser', x: 24, lift: 0, world: 'day' },
      { kind: 'mine', x: 30, lift: 20, world: 'both' },
    ],
  },
  {
    id: 'relief',
    w: 16,
    minTier: 0,
    maxTier: 4,
    relief: true,
    floors: [both(0, 16)],
    pieces: [
      { kind: 'coin', x: 3, lift: 70, world: 'both' },
      { kind: 'coin', x: 5, lift: 110, world: 'both' },
      { kind: 'coin', x: 7, lift: 140, world: 'both' },
      { kind: 'coin', x: 9, lift: 110, world: 'both' },
      { kind: 'coin', x: 11, lift: 70, world: 'both' },
      { kind: 'coin', x: 13.5, lift: 90, world: 'night' },
    ],
  },
  {
    id: 'arcs',
    w: 32,
    minTier: 0,
    maxTier: 2,
    floors: [both(0, 32)],
    pieces: [
      { kind: 'mine', x: 11, lift: 20, world: 'both' },
      { kind: 'coin', x: 11, lift: 130, world: 'both' },
      { kind: 'mine', x: 17, lift: 20, world: 'both' },
      { kind: 'coin', x: 17, lift: 150, world: 'both' },
      { kind: 'mine', x: 23, lift: 20, world: 'day' },
      { kind: 'coin', x: 23, lift: 120, world: 'night' },
      { kind: 'coin', x: 28, lift: 80, world: 'both' },
    ],
  },
  {
    id: 'gaps',
    w: 24,
    minTier: 1,
    maxTier: 4,
    floors: [both(0, 5), both(9, 5), both(18, 6)],
    pieces: [
      { kind: 'coin', x: 6.2, lift: 120, world: 'both' },
      { kind: 'coin', x: 7.4, lift: 160, world: 'both' },
      { kind: 'coin', x: 15, lift: 120, world: 'both' },
      { kind: 'coin', x: 16.2, lift: 160, world: 'both' },
    ],
  },
  {
    id: 'hardgaps',
    w: 26,
    minTier: 3,
    maxTier: 4,
    floors: [both(0, 5), both(10, 5), both(20, 6)],
    pieces: [
      { kind: 'coin', x: 7, lift: 150, world: 'both' },
      { kind: 'coin', x: 8, lift: 180, world: 'both' },
      { kind: 'coin', x: 14.5, lift: 150, world: 'both' },
      { kind: 'coin', x: 15.5, lift: 180, world: 'both' },
      { kind: 'mine', x: 12, lift: 20, world: 'both' },
    ],
  },
  {
    id: 'stair',
    w: 24,
    minTier: 1,
    maxTier: 3,
    floors: [
      both(0, 5, 0),
      both(5, 4, 64),
      both(9, 4, 112),
      both(13, 4, 64),
      both(17, 7, 0),
    ],
    pieces: [
      { kind: 'coin', x: 6.5, lift: 150, world: 'both' },
      { kind: 'coin', x: 10.5, lift: 200, world: 'both' },
      { kind: 'coin', x: 14.5, lift: 150, world: 'both' },
      { kind: 'mine', x: 20, lift: 20, world: 'both' },
    ],
  },
  {
    id: 'highroad',
    w: 26,
    minTier: 1,
    maxTier: 4,
    floors: [both(0, 26), { x: 6, w: 12, world: 'day', lift: 118 }],
    pieces: [
      { kind: 'mine', x: 8, lift: 20, world: 'both' },
      { kind: 'mine', x: 13, lift: 20, world: 'both' },
      { kind: 'mine', x: 17, lift: 20, world: 'night' },
      { kind: 'coin', x: 8, lift: 176, world: 'day' },
      { kind: 'coin', x: 11, lift: 190, world: 'day' },
      { kind: 'coin', x: 14, lift: 176, world: 'day' },
      { kind: 'coin', x: 22, lift: 90, world: 'both' },
    ],
  },
  {
    id: 'sawrun',
    w: 28,
    minTier: 1,
    maxTier: 4,
    floors: [both(0, 28)],
    pieces: [
      { kind: 'saw', x: 6, lift: 50, world: 'both' },
      { kind: 'coin', x: 6, lift: 22, world: 'both' },
      { kind: 'saw', x: 12, lift: 50, world: 'day' },
      { kind: 'coin', x: 12, lift: 22, world: 'day' },
      { kind: 'saw', x: 18, lift: 50, world: 'night' },
      { kind: 'coin', x: 18, lift: 22, world: 'night' },
      { kind: 'mine', x: 23, lift: 20, world: 'both' },
      { kind: 'coin', x: 23, lift: 130, world: 'both' },
    ],
  },
  {
    id: 'bobbers',
    w: 28,
    minTier: 2,
    maxTier: 4,
    floors: [both(0, 28)],
    pieces: [
      { kind: 'bob', x: 6, lift: 108, world: 'both' },
      { kind: 'bob', x: 12, lift: 140, world: 'day' },
      { kind: 'bob', x: 18, lift: 108, world: 'night' },
      { kind: 'coin', x: 9, lift: 70, world: 'both' },
      { kind: 'coin', x: 15, lift: 70, world: 'both' },
      { kind: 'coin', x: 22, lift: 120, world: 'both' },
      { kind: 'coin', x: 24.5, lift: 160, world: 'both' },
    ],
  },
  {
    id: 'gates',
    w: 36,
    minTier: 2,
    maxTier: 4,
    floors: [both(0, 36)],
    pieces: [
      { kind: 'shield', x: 5, lift: 108, world: 'night' },
      { kind: 'laser', x: 8, lift: 0, world: 'day' },
      { kind: 'coin', x: 8, lift: 210, world: 'night' },
      { kind: 'coin', x: 12, lift: 100, world: 'night' },
      { kind: 'laser', x: 20, lift: 0, world: 'night' },
      { kind: 'coin', x: 20, lift: 210, world: 'day' },
      { kind: 'coin', x: 24, lift: 100, world: 'day' },
      { kind: 'laser', x: 32, lift: 0, world: 'day' },
      { kind: 'coin', x: 32, lift: 210, world: 'night' },
    ],
  },
  {
    id: 'split',
    w: 28,
    minTier: 2,
    maxTier: 4,
    floors: [
      both(0, 6),
      { x: 6, w: 8, world: 'night', lift: 0 },
      { x: 6, w: 8, world: 'day', lift: 120 },
      both(14, 5),
      { x: 19, w: 5, world: 'day', lift: 0 },
      both(24, 4),
    ],
    pieces: [
      { kind: 'coin', x: 8, lift: 188, world: 'day' },
      { kind: 'coin', x: 10.5, lift: 200, world: 'day' },
      { kind: 'coin', x: 9, lift: 70, world: 'night' },
      { kind: 'mine', x: 20, lift: 20, world: 'day' },
      { kind: 'coin', x: 20, lift: 120, world: 'night' },
    ],
  },
  {
    id: 'drops',
    w: 30,
    minTier: 3,
    maxTier: 4,
    floors: [both(0, 30)],
    pieces: [
      { kind: 'shield', x: 6, lift: 112, world: 'night' },
      { kind: 'drop', x: 8, lift: 300, world: 'day' },
      { kind: 'coin', x: 8, lift: 80, world: 'night' },
      { kind: 'drop', x: 16, lift: 300, world: 'night' },
      { kind: 'coin', x: 16, lift: 80, world: 'day' },
      { kind: 'drop', x: 24, lift: 280, world: 'both' },
      { kind: 'coin', x: 24, lift: 160, world: 'both' },
    ],
  },
  {
    id: 'storm',
    w: 40,
    minTier: 4,
    maxTier: 4,
    floors: [both(0, 8), { x: 8, w: 6, world: 'night', lift: 0 }, both(14, 6), { x: 20, w: 6, world: 'day', lift: 0 }, both(26, 14)],
    pieces: [
      { kind: 'coin', x: 10, lift: 100, world: 'night' },
      { kind: 'saw', x: 16, lift: 50, world: 'both' },
      { kind: 'coin', x: 16, lift: 22, world: 'both' },
      { kind: 'shield', x: 18, lift: 104, world: 'day' },
      { kind: 'coin', x: 22, lift: 110, world: 'day' },
      { kind: 'laser', x: 30, lift: 0, world: 'night' },
      { kind: 'bob', x: 35, lift: 120, world: 'both' },
      { kind: 'coin', x: 35, lift: 200, world: 'both' },
    ],
  },
  {
    id: 'sentry',
    w: 60,
    minTier: 1,
    maxTier: 2,
    hint: 'A RIFT DRONE locks your lane, then dashes. Jump low, slide high, or SHIFT to bait it.',
    floors: [both(0, 60)],
    pieces: [
      { kind: 'coin', x: 4, lift: 78, world: 'both' },
      { kind: 'coin', x: 5.6, lift: 118, world: 'both' },
      { kind: 'drone', x: 12, lift: 0, world: 'day' },
      { kind: 'coin', x: 50, lift: 86, world: 'both' },
      { kind: 'coin', x: 52, lift: 126, world: 'both' },
      { kind: 'coin', x: 54, lift: 86, world: 'both' },
    ],
  },
  {
    id: 'sentry-night',
    w: 58,
    minTier: 1,
    maxTier: 3,
    floors: [both(0, 58)],
    pieces: [
      { kind: 'coin', x: 4, lift: 96, world: 'night' },
      { kind: 'drone', x: 12, lift: 0, world: 'night' },
      { kind: 'coin', x: 48, lift: 80, world: 'both' },
      { kind: 'coin', x: 50.2, lift: 120, world: 'both' },
      { kind: 'coin', x: 52.4, lift: 80, world: 'both' },
    ],
  },
  {
    id: 'sentry-shell',
    w: 64,
    minTier: 2,
    maxTier: 4,
    floors: [both(0, 64)],
    pieces: [
      { kind: 'shield', x: 5, lift: 108, world: 'night' },
      { kind: 'coin', x: 7, lift: 70, world: 'night' },
      { kind: 'drone', x: 16, lift: 0, world: 'day' },
      { kind: 'coin', x: 54, lift: 90, world: 'both' },
      { kind: 'coin', x: 56.4, lift: 130, world: 'both' },
    ],
  },
  {
    id: 'skysplit',
    w: 42,
    minTier: 1,
    maxTier: 3,
    hint: 'The gold pad vaults you onto the sky bridge. SHIFT to night to stay on the ground.',
    floors: [both(0, 42), both(11, 17, 168)],
    pieces: [
      { kind: 'pad', x: 6, lift: 0, world: 'day' },
      { kind: 'coin', x: 14, lift: 214, world: 'both' },
      { kind: 'coin', x: 16.4, lift: 236, world: 'both' },
      { kind: 'coin', x: 18.8, lift: 248, world: 'both' },
      { kind: 'coin', x: 21.2, lift: 236, world: 'both' },
      { kind: 'coin', x: 23.6, lift: 214, world: 'both' },
      { kind: 'coin', x: 10, lift: 78, world: 'both' },
      { kind: 'mine', x: 20, lift: 20, world: 'both' },
      { kind: 'coin', x: 20, lift: 118, world: 'both' },
      { kind: 'coin', x: 34, lift: 86, world: 'both' },
    ],
  },
  {
    id: 'phasepad',
    w: 44,
    minTier: 1,
    maxTier: 4,
    hint: 'SHIFT to light the night pad and take the sky. Stay in day to run underneath.',
    floors: [both(0, 44), { x: 11.5, w: 17, world: 'night', lift: 176 }],
    pieces: [
      { kind: 'pad', x: 6.5, lift: 0, world: 'night' },
      { kind: 'coin', x: 15, lift: 222, world: 'night' },
      { kind: 'coin', x: 17.6, lift: 246, world: 'night' },
      { kind: 'coin', x: 20.2, lift: 258, world: 'night' },
      { kind: 'coin', x: 22.8, lift: 246, world: 'night' },
      { kind: 'coin', x: 25.4, lift: 222, world: 'night' },
      { kind: 'coin', x: 12, lift: 80, world: 'day' },
      { kind: 'coin', x: 18, lift: 80, world: 'both' },
      { kind: 'mine', x: 24, lift: 20, world: 'day' },
      { kind: 'coin', x: 24, lift: 120, world: 'night' },
      { kind: 'coin', x: 36, lift: 90, world: 'both' },
    ],
  },
  {
    id: 'skybounce',
    w: 52,
    minTier: 2,
    maxTier: 4,
    hint: 'Phase in the air. Day shelves and night shelves take turns being solid.',
    floors: [
      both(0, 52),
      both(11, 9, 164),
      { x: 22, w: 8, world: 'night', lift: 188 },
      { x: 32, w: 8, world: 'day', lift: 164 },
    ],
    pieces: [
      { kind: 'pad', x: 6, lift: 0, world: 'both' },
      { kind: 'pad', x: 18.2, lift: 164, world: 'day' },
      { kind: 'pad', x: 28.2, lift: 188, world: 'night' },
      { kind: 'coin', x: 14.2, lift: 214, world: 'both' },
      { kind: 'coin', x: 16.6, lift: 228, world: 'day' },
      { kind: 'coin', x: 24.4, lift: 238, world: 'night' },
      { kind: 'coin', x: 27.2, lift: 252, world: 'night' },
      { kind: 'coin', x: 34.4, lift: 214, world: 'day' },
      { kind: 'coin', x: 37.2, lift: 228, world: 'day' },
      { kind: 'coin', x: 16, lift: 78, world: 'both' },
      { kind: 'mine', x: 26, lift: 20, world: 'both' },
      { kind: 'coin', x: 26, lift: 118, world: 'both' },
      { kind: 'coin', x: 46, lift: 88, world: 'both' },
    ],
  },
  {
    id: 'skyshell',
    w: 46,
    minTier: 2,
    maxTier: 4,
    hint: 'SHIFT to night, then launch to the sky SHELL. Stay in day to hop the mines.',
    floors: [both(0, 46), both(11.5, 17, 172)],
    pieces: [
      { kind: 'pad', x: 6.5, lift: 0, world: 'night' },
      { kind: 'shield', x: 20, lift: 214, world: 'night' },
      { kind: 'coin', x: 15, lift: 220, world: 'day' },
      { kind: 'coin', x: 17.6, lift: 242, world: 'day' },
      { kind: 'coin', x: 24.4, lift: 242, world: 'day' },
      { kind: 'coin', x: 27, lift: 220, world: 'day' },
      { kind: 'mine', x: 16, lift: 20, world: 'both' },
      { kind: 'mine', x: 24, lift: 20, world: 'both' },
      { kind: 'saw', x: 32, lift: 50, world: 'day' },
      { kind: 'coin', x: 32, lift: 22, world: 'day' },
      { kind: 'coin', x: 40, lift: 90, world: 'both' },
    ],
  },
  {
    id: 'skyvault',
    w: 62,
    minTier: 3,
    maxTier: 4,
    hint: 'SHIFT to night, then vault the sky route over the day gate and drone.',
    floors: [both(0, 62), { x: 11.5, w: 19, world: 'night', lift: 184 }],
    pieces: [
      { kind: 'pad', x: 6.5, lift: 0, world: 'night' },
      { kind: 'coin', x: 15, lift: 230, world: 'night' },
      { kind: 'coin', x: 17.6, lift: 254, world: 'night' },
      { kind: 'coin', x: 20.2, lift: 266, world: 'night' },
      { kind: 'coin', x: 22.8, lift: 254, world: 'night' },
      { kind: 'coin', x: 25.4, lift: 230, world: 'night' },
      { kind: 'laser', x: 18, lift: 0, world: 'day' },
      { kind: 'drone', x: 28, lift: 0, world: 'day' },
      { kind: 'mine', x: 36, lift: 20, world: 'both' },
      { kind: 'coin', x: 50, lift: 86, world: 'both' },
      { kind: 'coin', x: 52.4, lift: 126, world: 'both' },
    ],
  },
];

const BY_ID = new Map(CHUNKS.map((chunk) => [chunk.id, chunk]));

export function chunkById(id: string): Chunk {
  const chunk = BY_ID.get(id);
  if (!chunk) throw new Error(`missing chunk ${id}`);
  return chunk;
}

export const TUTORIAL_IDS = ['intro', 'slide', 'phase', 'nightbridge', 'daybridge', 'shell'];

export function pickChunk(tier: number, lastId: string, sinceRelief: number): Chunk {
  let pool = CHUNKS.filter(
    (chunk) => !chunk.tutorial && chunk.minTier <= tier && chunk.maxTier >= tier && chunk.id !== lastId,
  );
  if (sinceRelief >= 3) {
    const relief = pool.filter((chunk) => chunk.relief);
    if (relief.length) pool = relief;
  }
  if (!pool.length) pool = CHUNKS.filter((chunk) => chunk.relief);
  let total = 0;
  const weights = pool.map((chunk) => {
    const weight = chunk.relief ? (tier >= 3 ? 1 : 3) : 2;
    total += weight;
    return weight;
  });
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}
