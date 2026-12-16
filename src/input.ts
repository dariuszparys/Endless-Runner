import Phaser from 'phaser';

export interface FrameInput {
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  phasePressed: boolean;
  pausePressed: boolean;
  confirmPressed: boolean;
  mutePressed: boolean;
  backPressed: boolean;
}

const prev = {
  jump: false,
  phase: false,
  pause: false,
  confirm: false,
  mute: false,
  back: false,
};

interface KeySet {
  jump: Phaser.Input.Keyboard.Key[];
  slide: Phaser.Input.Keyboard.Key[];
  phase: Phaser.Input.Keyboard.Key[];
  pause: Phaser.Input.Keyboard.Key[];
  confirm: Phaser.Input.Keyboard.Key[];
  mute: Phaser.Input.Keyboard.Key[];
  back: Phaser.Input.Keyboard.Key[];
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
  if (existing && existing.jump[0]?.enabled) return existing;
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

export function readInput(scene: Phaser.Scene): FrameInput {
  const keys = bindKeys(scene);
  const pad = scene.input.gamepad?.getPad(0);
  const stickY = pad?.leftStick?.y ?? 0;
  const jumpHeld = (!!keys && anyDown(keys.jump)) || padDown(pad, 0) || stickY < -0.55 || padDown(pad, 12);
  const slideHeld =
    (!!keys && anyDown(keys.slide)) || padDown(pad, 1) || stickY > 0.55 || padDown(pad, 13);
  const phaseHeld = (!!keys && anyDown(keys.phase)) || padDown(pad, 2) || padDown(pad, 3) || padDown(pad, 4);
  const pauseHeld = (!!keys && anyDown(keys.pause)) || padDown(pad, 9);
  const confirmHeld = (!!keys && anyDown(keys.confirm)) || padDown(pad, 0);
  const muteHeld = !!keys && anyDown(keys.mute);
  const backHeld = (!!keys && anyDown(keys.back)) || padDown(pad, 1) || padDown(pad, 8);

  const frame: FrameInput = {
    jumpHeld,
    jumpPressed: jumpHeld && !prev.jump,
    slideHeld,
    phasePressed: phaseHeld && !prev.phase,
    pausePressed: pauseHeld && !prev.pause,
    confirmPressed: confirmHeld && !prev.confirm,
    mutePressed: muteHeld && !prev.mute,
    backPressed: backHeld && !prev.back,
  };
  prev.jump = jumpHeld;
  prev.phase = phaseHeld;
  prev.pause = pauseHeld;
  prev.confirm = confirmHeld;
  prev.mute = muteHeld;
  prev.back = backHeld;
  return frame;
}
