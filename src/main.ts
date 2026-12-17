import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/700.css';
import Phaser from 'phaser';
import './style.css';
import { audio } from './audio';
import { DEBUG, GRAVITY, VIEW_H, VIEW_W } from './config';
import { BootScene } from './scenes/BootScene';
import { GameOverScene } from './scenes/GameOverScene';
import { GameScene } from './scenes/GameScene';
import { OnboardScene } from './scenes/OnboardScene';
import { PreloadScene } from './scenes/PreloadScene';
import { TitleScene } from './scenes/TitleScene';

const unlock = () => {
  audio.unlock();
  window.removeEventListener('pointerdown', unlock);
  window.removeEventListener('keydown', unlock);
};
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

const params = new URLSearchParams(window.location.search);

new Phaser.Game({
  type: params.has('canvas') ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'game',
  width: VIEW_W,
  height: VIEW_H,
  backgroundColor: '#071018',
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: false,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: GRAVITY },
      debug: DEBUG,
    },
  },
  input: {
    keyboard: true,
    gamepad: true,
  },
  scene: [BootScene, PreloadScene, TitleScene, OnboardScene, GameScene, GameOverScene],
});
