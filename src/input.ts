import Phaser from 'phaser';
import { COARSE, PROBE } from './config';

export type InputDevice = 'keyboard' | 'gamepad' | 'touch';

export interface FrameInput {
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  phasePressed: boolean;
  pausePressed: boolean;
  /** Gamepad Start only. Esc stays on pausePressed so the title can tell them apart. */
  startPressed: boolean;
  confirmPressed: boolean;
  mutePressed: boolean;
  backPressed: boolean;
  /** -1 left, 1 right, 0 none. Edge-triggered. Does not move the runner. */
  nav: -1 | 0 | 1;
  /** -1 up, 1 down, 0 none. Edge-triggered. Title menus only; play still uses jump/slide. */
  navY: -1 | 0 | 1;
  device: InputDevice;
}

const prev = {
  jump: false,
  phase: false,
  pause: false,
  start: false,
  confirm: false,
  mute: false,
  back: false,
  left: false,
  right: false,
  up: false,
  down: false,
};

let device: InputDevice = COARSE ? 'touch' : 'keyboard';

interface KeySet {
  jump: Phaser.Input.Keyboard.Key[];
  slide: Phaser.Input.Keyboard.Key[];
  phase: Phaser.Input.Keyboard.Key[];
  pause: Phaser.Input.Keyboard.Key[];
  confirm: Phaser.Input.Keyboard.Key[];
  mute: Phaser.Input.Keyboard.Key[];
  back: Phaser.Input.Keyboard.Key[];
  left: Phaser.Input.Keyboard.Key[];
  right: Phaser.Input.Keyboard.Key[];
  up: Phaser.Input.Keyboard.Key[];
  down: Phaser.Input.Keyboard.Key[];
}

// Keys belong to a scene's keyboard plugin and are destroyed when that scene
// shuts down. A restart reuses the scene object, so a dead set must be rebuilt.
const keySets = new WeakMap<Phaser.Scene, KeySet>();

function anyDown(list: Phaser.Input.Keyboard.Key[]): boolean {
  for (const key of list) if (key.isDown) return true;
  return false;
}

function bindKeys(scene: Phaser.Scene): KeySet | null {
  const kb = scene.input.keyboard;
  if (!kb) return null;
  const existing = keySets.get(scene);
  // Shutdown destroys the plugin's keys but can leave the old objects looking enabled.
  const live = !!existing && kb.keys[existing.jump[0]?.keyCode ?? -1] === existing.jump[0];
  if (existing && live && existing.left[0] && existing.up[0]) return existing;
  const K = Phaser.Input.Keyboard.KeyCodes;
  const add = (...codes: number[]) => codes.map((code) => kb.addKey(code));
  const created: KeySet = {
    jump: add(K.SPACE, K.W, K.UP, K.Z),
    slide: add(K.S, K.DOWN, K.CTRL),
    phase: add(K.SHIFT, K.K, K.J, K.F, K.X),
    pause: add(K.ESC, K.P),
    confirm: add(K.SPACE, K.ENTER),
    mute: add(K.M),
    back: add(K.ESC, K.BACKSPACE),
    left: add(K.LEFT, K.A),
    right: add(K.RIGHT, K.D),
    up: add(K.UP, K.W),
    down: add(K.DOWN, K.S),
  };
  kb.addCapture([
    K.SPACE,
    K.UP,
    K.DOWN,
    K.LEFT,
    K.RIGHT,
    K.W,
    K.A,
    K.S,
    K.D,
    K.ENTER,
  ]);
  scene.input.addPointer(4);
  keySets.set(scene, created);
  return created;
}

function padDown(pad: Phaser.Input.Gamepad.Gamepad | null | undefined, index: number): boolean {
  const button = pad?.buttons[index];
  return !!button && button.pressed;
}

function watchDevice(
  scene: Phaser.Scene,
  keys: KeySet | null,
  pad: Phaser.Input.Gamepad.Gamepad | null | undefined,
): void {
  const pointer = scene.input.activePointer;
  if (pointer.wasTouch && pointer.isDown) {
    device = 'touch';
    return;
  }
  const stickX = Math.abs(pad?.leftStick?.x ?? 0);
  const stickY = Math.abs(pad?.leftStick?.y ?? 0);
  const padAny = stickX > 0.4 || stickY > 0.4 || (pad?.buttons?.some((b) => b.pressed) ?? false);
  if (padAny) {
    device = 'gamepad';
    return;
  }
  const keyDown =
    !!keys &&
    (anyDown(keys.jump) ||
      anyDown(keys.slide) ||
      anyDown(keys.phase) ||
      anyDown(keys.pause) ||
      anyDown(keys.confirm) ||
      anyDown(keys.mute) ||
      anyDown(keys.left) ||
      anyDown(keys.right) ||
      anyDown(keys.up) ||
      anyDown(keys.down));
  if (keyDown) device = 'keyboard';
}

export function inputDevice(): InputDevice {
  return device;
}

export function controlName(action: 'jump' | 'slide' | 'phase', which: InputDevice = device): string {
  if (which === 'touch') return action === 'jump' ? 'JUMP' : action === 'slide' ? 'SLIDE' : 'PHASE';
  if (which === 'gamepad') return action === 'jump' ? 'A' : action === 'slide' ? 'B' : 'X';
  return action === 'jump' ? 'SPACE' : action === 'slide' ? 'DOWN' : 'SHIFT';
}

export function adaptHint(hint: string, which: InputDevice): string {
  if (which === 'keyboard') return hint;
  return hint
    .replaceAll('SPACE', controlName('jump', which))
    .replaceAll('DOWN', controlName('slide', which))
    .replaceAll('SHIFT', controlName('phase', which));
}

export function openingHint(which: InputDevice): string {
  if (which === 'touch') return 'JUMP hops.  SLIDE ducks.  PHASE swaps worlds.';
  const jump = controlName('jump', which);
  const slide = controlName('slide', which);
  const phase = controlName('phase', which);
  const pause = which === 'gamepad' ? 'START' : 'P';
  return `${jump} jump    ${slide} slide    ${phase} phase    ${pause} pause`;
}

export function debugSetDevice(next: InputDevice): void {
  if (!PROBE) return;
  device = next;
}

if (PROBE && typeof window !== 'undefined') {
  (window as unknown as { __echoDevice?: (next: InputDevice) => void }).__echoDevice = debugSetDevice;
}

/** Phaser can leave the keyboard cursor past a queue it already cleared, which drops every later key. */
export function syncKeyboard(scene: Phaser.Scene): void {
  const kb = scene.input.keyboard as
    | (Phaser.Input.Keyboard.KeyboardPlugin & {
        _queueIndex?: number;
        manager?: { queue?: unknown[] };
      })
    | null;
  const queue = kb?.manager?.queue;
  if (!kb || !queue) return;
  if ((kb._queueIndex ?? 0) > queue.length) kb._queueIndex = queue.length;
}

export function readInput(scene: Phaser.Scene): FrameInput {
  syncKeyboard(scene);
  const keys = bindKeys(scene);
  const pad = scene.input.gamepad?.getPad(0);
  watchDevice(scene, keys, pad);
  const stickX = pad?.leftStick?.x ?? 0;
  const stickY = pad?.leftStick?.y ?? 0;
  const jumpHeld = (!!keys && anyDown(keys.jump)) || padDown(pad, 0) || stickY < -0.55 || padDown(pad, 12);
  const slideHeld =
    (!!keys && anyDown(keys.slide)) || padDown(pad, 1) || stickY > 0.55 || padDown(pad, 13);
  const phaseHeld = (!!keys && anyDown(keys.phase)) || padDown(pad, 2) || padDown(pad, 3) || padDown(pad, 4);
  const pauseHeld = (!!keys && anyDown(keys.pause)) || padDown(pad, 9);
  const startHeld = padDown(pad, 9);
  const confirmHeld = (!!keys && anyDown(keys.confirm)) || padDown(pad, 0);
  const muteHeld = !!keys && anyDown(keys.mute);
  const backHeld = (!!keys && anyDown(keys.back)) || padDown(pad, 1) || padDown(pad, 8);
  const leftHeld = (!!keys && anyDown(keys.left)) || padDown(pad, 14) || stickX < -0.55;
  const rightHeld = (!!keys && anyDown(keys.right)) || padDown(pad, 15) || stickX > 0.55;
  const upHeld = (!!keys && anyDown(keys.up)) || padDown(pad, 12) || stickY < -0.55;
  const downHeld = (!!keys && anyDown(keys.down)) || padDown(pad, 13) || stickY > 0.55;
  let nav: -1 | 0 | 1 = 0;
  if (leftHeld && !prev.left) nav = -1;
  else if (rightHeld && !prev.right) nav = 1;
  let navY: -1 | 0 | 1 = 0;
  if (upHeld && !prev.up) navY = -1;
  else if (downHeld && !prev.down) navY = 1;

  const frame: FrameInput = {
    jumpHeld,
    jumpPressed: jumpHeld && !prev.jump,
    slideHeld,
    phasePressed: phaseHeld && !prev.phase,
    pausePressed: pauseHeld && !prev.pause,
    startPressed: startHeld && !prev.start,
    confirmPressed: confirmHeld && !prev.confirm,
    mutePressed: muteHeld && !prev.mute,
    backPressed: backHeld && !prev.back,
    nav,
    navY,
    device,
  };
  prev.jump = jumpHeld;
  prev.phase = phaseHeld;
  prev.pause = pauseHeld;
  prev.start = startHeld;
  prev.confirm = confirmHeld;
  prev.mute = muteHeld;
  prev.back = backHeld;
  prev.left = leftHeld;
  prev.right = rightHeld;
  prev.up = upHeld;
  prev.down = downHeld;
  return frame;
}
