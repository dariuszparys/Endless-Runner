import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '../config';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#071018');
    const g = this.add.graphics();
    const paint = (p: number) => {
      g.clear();
      g.fillStyle(0x102830, 1);
      g.fillRoundedRect(VIEW_W / 2 - 150, VIEW_H / 2, 300, 10, 5);
      g.fillStyle(0x7eebcf, 1);
      g.fillRoundedRect(VIEW_W / 2 - 150, VIEW_H / 2, 300 * p, 10, 5);
    };
    paint(0.25);
    let left = false;
    const go = () => {
      if (left) return;
      left = true;
      paint(1);
      this.scene.start('Preload');
    };
    const fonts = document.fonts;
    if (!fonts) {
      go();
      return;
    }
    void fonts.load('700 32px Fredoka').then(go, go);
    window.setTimeout(go, 1200);
  }
}
