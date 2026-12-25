import Phaser from 'phaser';
import { audio } from '../audio';
import { Backdrop } from '../backdrop';
import { formatNum, textStyle, VIEW_W, type RunResult } from '../config';
import { readInput } from '../input';
import { clearBoard, loadSave } from '../save';

const EMPTY: RunResult = {
  score: 0,
  meters: 0,
  coins: 0,
  echoes: 0,
  maxCombo: 1,
  distPoints: 0,
  coinPoints: 0,
  echoPoints: 0,
  shellPoints: 0,
  launchPoints: 0,
  slamPoints: 0,
  rank: -1,
  isNewBest: false,
  runId: '',
};

export class GameOverScene extends Phaser.Scene {
  private result: RunResult = EMPTY;
  private lock = 420;
  private shown = 0;
  private scoreText!: Phaser.GameObjects.Text;
  private leaving = false;

  constructor() {
    super('GameOver');
  }

  init(data: Partial<RunResult>): void {
    this.result = { ...EMPTY, ...data };
  }

  create(): void {
    this.leaving = false;
    this.lock = 420;
    this.shown = 0;
    this.cameras.main.setScroll(0, 0);
    audio.setMood('over');
    const backdrop = new Backdrop(this);
    backdrop.setMix(0.65);

    this.add.rectangle(VIEW_W / 2, 270, VIEW_W, 540, 0x071018, 0.45).setDepth(15);

    this.add.text(VIEW_W / 2, 36, 'GAME OVER', textStyle(40, '#ffd0d0', true)).setOrigin(0.5).setDepth(20);
    this.scoreText = this.add
      .text(VIEW_W / 2, 88, '0', textStyle(42, '#fff8ee', true))
      .setOrigin(0.5)
      .setDepth(20);

    const r = this.result;
    this.add
      .text(
        VIEW_W / 2,
        132,
        `${r.meters}m × 10  =  ${formatNum(r.distPoints)}     coins  ${formatNum(r.coinPoints)}     echoes  ${formatNum(r.echoPoints)}${r.shellPoints ? `     shell  ${formatNum(r.shellPoints)}` : ''}${r.launchPoints ? `     launch  ${formatNum(r.launchPoints)}` : ''}${r.slamPoints ? `     slam  ${formatNum(r.slamPoints)}` : ''}`,
        textStyle(13, '#d9fff4'),
      )
      .setOrigin(0.5)
      .setDepth(20);

    const banner = r.isNewBest ? 'NEW BEST' : r.rank > 0 ? `RANK ${r.rank}` : 'KEEP RUNNING';
    const bannerColor = r.isNewBest ? '#ffe08a' : '#fff8ee';
    this.add.text(VIEW_W / 2, 162, banner, textStyle(18, bannerColor, true)).setOrigin(0.5).setDepth(20);

    this.add.text(VIEW_W / 2, 198, 'LEADERBOARD', textStyle(16, '#fff8ee', true)).setOrigin(0.5).setDepth(20);
    const board = loadSave().board;
    if (!board.length) {
      this.add.text(VIEW_W / 2, 250, 'No scores yet.', textStyle(14, '#d5fff2')).setOrigin(0.5).setDepth(20);
    } else {
      board.forEach((entry, i) => {
        const color = i === 0 ? '#ffe08a' : i === 1 ? '#e6e6e6' : i === 2 ? '#e0b080' : '#fff8ee';
        const mark = entry.id === r.runId ? '>' : ' ';
        const line = `${mark} ${i + 1}   ${formatNum(entry.score).padStart(8, ' ')}    ${entry.meters}m    ${entry.coins} coins`;
        this.add.text(VIEW_W / 2, 228 + i * 24, line, textStyle(14, color)).setOrigin(0.5).setDepth(20);
      });
    }

    const retry = this.button(VIEW_W / 2 - 150, 500, 'RETRY', () => this.go('Game'));
    const title = this.button(VIEW_W / 2, 500, 'TITLE', () => this.go('Title'));
    const clear = this.button(VIEW_W / 2 + 160, 500, 'CLEAR', () => {
      clearBoard();
      this.scene.restart(this.result);
    });
    this.add.text(VIEW_W / 2, 472, 'SPACE retries     ESC title', textStyle(14, '#fff8ee', true)).setOrigin(0.5).setDepth(20);
    this.input.keyboard?.resetKeys();
    readInput(this);
    void retry;
    void title;
    void clear;
  }

  update(_time: number, delta: number): void {
    if (this.leaving) return;
    this.lock -= delta;
    this.shown += (this.result.score - this.shown) * Math.min(1, delta / 160);
    if (Math.abs(this.result.score - this.shown) < 1) this.shown = this.result.score;
    this.scoreText.setText(formatNum(this.shown));
    const input = readInput(this);
    if (this.lock > 0) return;
    if (input.mutePressed) {
      audio.toggleMute();
      audio.ui();
    }
    if (input.confirmPressed || input.jumpPressed) this.go('Game');
    else if (input.backPressed) this.go('Title');
  }

  private button(x: number, y: number, label: string, onClick: () => void): Phaser.GameObjects.Text {
    const text = this.add.text(x, y, label, textStyle(20, '#fff8ee', true)).setOrigin(0.5).setDepth(21);
    text.setInteractive({ useHandCursor: true });
    text.on('pointerover', () => text.setScale(1.08));
    text.on('pointerout', () => text.setScale(1));
    text.on('pointerdown', () => {
      if (this.lock > 0 || this.leaving) return;
      onClick();
    });
    return text;
  }

  private go(scene: 'Game' | 'Title'): void {
    if (this.leaving || this.lock > 0) return;
    this.leaving = true;
    audio.ui();
    if (scene === 'Title') audio.setMood('title');
    this.scene.start(scene);
  }
}
