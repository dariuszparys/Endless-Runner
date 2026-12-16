import Phaser from 'phaser';
import { generateArt } from '../art';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#071018');
    this.time.delayedCall(20, () => {
      generateArt(this);
      this.scene.start('Title');
    });
  }
}
