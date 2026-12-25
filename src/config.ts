export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 448;
export const CELL = 32;

export const START_SPEED = 210;
export const BASE_SPEED = 380;
export const MAX_SPEED = 560;

/** Visual run speed in px/s. 0 m is 210. It eases toward 560 and is about 552 by 1600 m. */
export function runSpeed(meters: number): number {
  const rise = 1 - Math.exp(-Math.max(0, meters) / 420);
  return START_SPEED + (MAX_SPEED - START_SPEED) * rise;
}

/**
 * Chunk spacing reference in px/s. Time between cells is CELL / pace.
 * 0 m is 270 (119 ms/cell). By 640 m it is back to 380 (84 ms/cell), the density the course was built for.
 */
export function chunkPace(meters: number): number {
  const t = Math.min(1, Math.max(0, meters) / 640);
  const s = t * t * (3 - 2 * t);
  return 270 + (BASE_SPEED - 270) * s;
}
export const GRAVITY = 3000;
export const JUMP_V = -910;
/** Ground pads vault onto sky platforms around lift 150–230. Apex stays inside VIEW_H. */
export const LAUNCH_V = -1240;
/** Raised pads hop to the next sky shelf without clipping the top of the view. */
export const LAUNCH_BOUNCE_V = -760;
export const LAUNCH_LOCK_MS = 340;
export const LAUNCH_BONUS = 150;
/** Dive-Slam onto a solid pad. Stronger than a walk-on launch, still inside VIEW_H. */
export const SUPER_LAUNCH_V = -1380;
export const SUPER_LAUNCH_BOUNCE_V = -880;
export const SUPER_LAUNCH_BONUS = 250;
export const SUPER_LAUNCH_LOCK_MS = 380;
/** Instant downward speed when a Dive-Slam starts. */
export const DIVE_V = 980;
/** Extra gravity while diving, on top of world GRAVITY. */
export const DIVE_GRAVITY = 2800;
export const SLAM_RADIUS = 68;
export const SLAM_BONUS = 200;
export const SLAM_LAND_MS = 160;
export const JUMP_CUT = 0.5;
export const COYOTE_MS = 120;
export const BUFFER_MS = 140;
export const PHASE_CD_MS = 680;
export const SLIP_MS = 190;
export const SLIDE_MIN_MS = 240;
export const ECHO_LIFE_MS = 700;
export const SHIELD_MS = 2600;
export const SHIELD_WARN_MS = 900;
export const MAX_COMBO = 8;
export const COMBO_WINDOW_MS = 2400;

export const FONT = 'Fredoka, "Trebuchet MS", "Segoe UI", sans-serif';

export const DEBUG =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug');

export const PROBE =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('probe');

export const COARSE =
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

export const REDUCE_MOTION =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export type WorldId = 'day' | 'night' | 'both';

export interface RunResult {
  score: number;
  meters: number;
  coins: number;
  echoes: number;
  maxCombo: number;
  distPoints: number;
  coinPoints: number;
  echoPoints: number;
  shellPoints: number;
  launchPoints: number;
  slamPoints: number;
  rank: number;
  isNewBest: boolean;
  runId: string;
}

export function formatNum(n: number): string {
  return Math.floor(n).toLocaleString('en-US');
}

export function textStyle(
  size: number,
  color = '#fff8ee',
  bold = false,
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    fontStyle: bold ? 'bold' : 'normal',
    stroke: '#102038',
    strokeThickness: Math.max(3, Math.round(size / 5.5)),
  };
}

export function comboName(combo: number): string {
  if (combo >= 8) return 'ETERNAL';
  if (combo >= 6) return 'RIFT DANCE';
  if (combo >= 4) return 'ECHO CHAIN';
  if (combo >= 3) return 'BRAID';
  if (combo >= 2) return 'LINK';
  return '';
}

export function tierFor(meters: number): number {
  if (meters < 220) return 0;
  if (meters < 520) return 1;
  if (meters < 900) return 2;
  if (meters < 1400) return 3;
  return 4;
}

export function biomeIndexFor(meters: number): number {
  if (meters < 380) return 0;
  if (meters < 860) return 1;
  if (meters < 1450) return 2;
  return 3;
}
