import Phaser from 'phaser';
import { audio } from '../audio';
import { Backdrop } from '../backdrop';
import {
  formatNum,
  GROUND_Y,
  textStyle,
  VIEW_H,
  VIEW_W,
} from '../config';
import { readInput } from '../input';
import { loadSave } from '../save';

export class TitleScene extends Phaser.Scene {
  private backdrop!: Backdrop;
  private scroll = 0;
  private mix = 0;
  private leaving = false;
  private ground!: Phaser.GameObjects.TileSprite;
  private prompt!: Phaser.GameObjects.Text;
  private muteText!: Phaser.GameObjects.Text;

  constructor() {
    super('Title');
  }

  create(): void {
    this.leaving = false;
    this.scroll = 0;
    this.mix = 0;
    this.cameras.main.setScroll(0, 0);
    audio.unduck();
    audio.setMood('title');
    audio.setSide('day');

    this.backdrop = new Backdrop(this);
    this.ground = this.add
      .tileSprite(0, GROUND_Y, VIEW_W, 96, 'ground-hills-both-0')
      .setOrigin(0, 0)
      .setDepth(6)
      .setScrollFactor(0);

    const runner = this.add.sprite(280, GROUND_Y, 'runner', 0).setOrigin(0.5, 1).setDepth(11);
    runner.play('run');
    const ghost = this.add
      .sprite(250, GROUND_Y, 'runner', 0)
      .setOrigin(0.5, 1)
      .setDepth(10)
      .setAlpha(0.4)
      .setTint(0xb9f6ff);
    ghost.play('run');
    const glow = this.add.image(280, GROUND_Y - 28, 'glow').setDepth(10).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.45).setTint(0xffe08a);

    for (let i = 0; i < 5; i++) {
      const coin = this.add.sprite(430 + i * 70, GROUND_Y - 90 - (i % 2) * 36, 'coin-day', 0).setDepth(8);
      this.tweens.add({
        targets: coin,
        y: coin.y - 14,
        duration: 700 + i * 80,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    this.add
      .text(VIEW_W / 2, 78, 'ECHO RUN', textStyle(64, '#fff8ee', true))
      .setOrigin(0.5)
      .setDepth(20);
    this.add
      .text(VIEW_W / 2, 142, 'Two worlds. One ribbon.', textStyle(20, '#e7fff6'))
      .setOrigin(0.5)
      .setDepth(20);

    const save = loadSave();
    this.add
      .text(VIEW_W / 2, 196, `BEST  ${formatNum(save.best)}`, textStyle(18, '#ffe08a', true))
      .setOrigin(0.5)
      .setDepth(20);

    const help = [
      'SPACE  jump          DOWN  slide          SHIFT  phase',
      'A gamepad jumps, X phases, Start pauses',
      'Phase through a gate and your echo keeps the world you left.',
      'A shell lives in one world. Take it, then smash.',
    ];
    help.forEach((line, i) => {
      this.add
        .text(VIEW_W / 2, 244 + i * 26, line, textStyle(15, i >= 2 ? '#c9fff2' : '#fff8ee'))
        .setOrigin(0.5)
        .setDepth(20);
    });

    this.prompt = this.add
      .text(VIEW_W / 2, 372, 'PRESS START', textStyle(28, '#fff8ee', true))
      .setOrigin(0.5)
      .setDepth(20);
    this.add
      .text(VIEW_W / 2, VIEW_H - 36, 'Born from Dariusz’s endless runner', textStyle(13, '#d5fff2'))
      .setOrigin(0.5)
      .setDepth(20);
    this.muteText = this.add
      .text(VIEW_W - 20, 20, '', textStyle(13, '#ffe08a'))
      .setOrigin(1, 0)
      .setDepth(20);

    this.tweens.add({
      targets: this,
      mix: 1,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.input.once('pointerdown', () => this.startGame());
    void glow;
    void runner;
  }

  update(_time: number, delta: number): void {
    if (this.leaving) return;
    this.scroll += delta * 0.14;
    this.backdrop.scroll(this.scroll);
    this.backdrop.setMix(this.mix);
    this.ground.tilePositionX = this.scroll * 0.8;
    this.prompt.setAlpha(0.45 + Math.sin(this.time.now / 180) * 0.55);
    this.muteText.setText(audio.isMuted ? 'MUTED' : '');
    const input = readInput(this);
    if (input.mutePressed) {
      audio.toggleMute();
      audio.ui();
    }
    if (input.confirmPressed || input.jumpPressed || input.pausePressed) this.startGame();
  }

  private startGame(): void {
    if (this.leaving) return;
    this.leaving = true;
    audio.unlock();
    audio.ui();
    this.scene.start('Game');
  }
}
