import Phaser from 'phaser';
import { audio } from '../audio';
import { Backdrop } from '../backdrop';
import { formatNum, GROUND_Y, PROBE, textStyle, VIEW_H, VIEW_W } from '../config';
import { readInput, type InputDevice } from '../input';
import { isFreshVisit, loadSave } from '../save';

export class TitleScene extends Phaser.Scene {
  ready = false;
  fresh = false;
  selected: 'practice' | 'run' = 'run';
  practiceLabel = 'PRACTICE';

  private backdrop!: Backdrop;
  private scroll = 0;
  private mix = 0;
  private leaving = false;
  private ground!: Phaser.GameObjects.TileSprite;
  private practiceText!: Phaser.GameObjects.Text;
  private runText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private mark!: Phaser.GameObjects.Graphics;
  private muteText!: Phaser.GameObjects.Text;

  constructor() {
    super('Title');
  }

  create(): void {
    this.leaving = false;
    this.ready = false;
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

    const runner = this.add.sprite(220, GROUND_Y, 'runner', 0).setOrigin(0.5, 1).setDepth(11);
    runner.play('run');
    const ghost = this.add.sprite(188, GROUND_Y, 'runner', 0).setOrigin(0.5, 1).setDepth(10).setAlpha(0.4).setTint(0xb9f6ff);
    ghost.play('run');
    this.add.image(220, GROUND_Y - 28, 'glow').setDepth(10).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.45).setTint(0xffe08a);

    this.add.text(VIEW_W / 2, 72, 'ECHO RUN', textStyle(64, '#fff8ee', true)).setOrigin(0.5).setDepth(20);
    this.add.text(VIEW_W / 2, 132, 'Two worlds. One ribbon.', textStyle(20, '#e7fff6')).setOrigin(0.5).setDepth(20);

    const save = loadSave();
    this.fresh = isFreshVisit();
    this.selected = this.fresh ? 'practice' : 'run';
    this.practiceLabel = save.onboarded ? 'PRACTICE AGAIN' : 'PRACTICE';

    this.add
      .text(VIEW_W / 2, 176, `BEST  ${formatNum(save.best)}`, textStyle(18, '#ffe08a', true))
      .setOrigin(0.5)
      .setDepth(20);

    const note = this.fresh
      ? 'New here? Practice the controls first. A run is right beside it.'
      : save.onboarded
        ? 'Practice again any time, or start a run.'
        : 'Practice the controls any time, or start a run.';
    this.add.text(VIEW_W / 2, 214, note, textStyle(16, '#c9fff2')).setOrigin(0.5).setDepth(20);

    this.mark = this.add.graphics().setDepth(19);
    this.practiceText = this.choice(286, this.practiceLabel, 'practice');
    this.runText = this.choice(348, 'RUN', 'run');
    this.hintText = this.add.text(VIEW_W / 2, 408, '', textStyle(15, '#fff8ee')).setOrigin(0.5).setDepth(20);
    this.add
      .text(
        VIEW_W / 2,
        448,
        'Practice teaches jump, slide, phase, and the shell. It never scores.',
        textStyle(14, '#d5fff2'),
      )
      .setOrigin(0.5)
      .setDepth(20);
    this.add
      .text(VIEW_W / 2, VIEW_H - 28, 'Born from Dariusz’s endless runner', textStyle(13, '#d5fff2'))
      .setOrigin(0.5)
      .setDepth(20);
    this.muteText = this.add.text(VIEW_W - 20, 20, '', textStyle(13, '#ffe08a')).setOrigin(1, 0).setDepth(20);

    this.tweens.add({
      targets: this,
      mix: 1,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.paint();
    // Drop keys that were held in the previous scene, then let later presses through.
    this.input.keyboard?.resetKeys();
    readInput(this);
    this.ready = true;
    if (PROBE) (window as unknown as { __echoTitle?: TitleScene }).__echoTitle = this;
  }

  update(_time: number, delta: number): void {
    if (this.leaving) return;
    this.scroll += delta * 0.14;
    this.backdrop.scroll(this.scroll);
    this.backdrop.setMix(this.mix);
    this.ground.tilePositionX = this.scroll * 0.8;
    this.muteText.setText(audio.isMuted ? 'MUTED' : '');
    const input = readInput(this);
    this.hintText.setText(this.hintLine(input.device));
    if (input.mutePressed) {
      audio.toggleMute();
      audio.ui();
    }
    const up = input.navY < 0 || input.nav < 0;
    const down = input.navY > 0 || input.nav > 0;
    if (up && this.selected !== 'practice') {
      this.selected = 'practice';
      audio.ui();
    } else if (down && this.selected !== 'run') {
      this.selected = 'run';
      audio.ui();
    }
    this.paint();
    // UP still counts as jump in play; on the title it only moves the highlight.
    const jumpConfirms = input.jumpPressed && input.navY === 0;
    if (input.confirmPressed || jumpConfirms || input.startPressed) this.go(this.selected);
  }

  private choice(y: number, label: string, mode: 'practice' | 'run'): Phaser.GameObjects.Text {
    const hit = this.add.rectangle(VIEW_W / 2, y, 460, 52, 0xffffff, 0.001).setDepth(20).setInteractive({ useHandCursor: true });
    const text = this.add.text(VIEW_W / 2, y, label, textStyle(28, '#fff8ee', true)).setOrigin(0.5).setDepth(21);
    text.setInteractive({ useHandCursor: true });
    const pick = () => this.go(mode);
    hit.on('pointerdown', pick);
    text.on('pointerdown', pick);
    return text;
  }

  private paint(): void {
    const y = this.selected === 'practice' ? 286 : 348;
    this.mark.clear();
    this.mark.fillStyle(0xffe08a, 0.14);
    this.mark.fillRoundedRect(VIEW_W / 2 - 230, y - 28, 460, 56, 16);
    this.mark.lineStyle(2, 0xffe08a, 0.9);
    this.mark.strokeRoundedRect(VIEW_W / 2 - 230, y - 28, 460, 56, 16);
    this.practiceText.setColor(this.selected === 'practice' ? '#ffe08a' : '#d5fff2');
    this.runText.setColor(this.selected === 'run' ? '#ffe08a' : '#fff8ee');
    this.practiceText.setScale(this.selected === 'practice' ? 1.06 : 1);
    this.runText.setScale(this.selected === 'run' ? 1.06 : 1);
  }

  private hintLine(which: InputDevice): string {
    if (which === 'touch') return 'Tap PRACTICE or RUN';
    if (which === 'gamepad') return 'D-PAD chooses.  A or START confirms.';
    return 'ARROWS choose.  SPACE confirms.';
  }

  private go(mode: 'practice' | 'run'): void {
    if (this.leaving) return;
    this.leaving = true;
    this.selected = mode;
    audio.unlock();
    audio.ui();
    this.scene.start(mode === 'practice' ? 'Onboard' : 'Game');
  }
}
