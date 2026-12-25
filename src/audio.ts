import { setMuted as persistMuted, loadSave } from './save';

type Mood = 'title' | 'run' | 'over';
type Side = 'day' | 'night';

const MAJOR = [0, 2, 4, 7, 9];
const MINOR = [0, 3, 5, 7, 10];

const LEAD = [
  0, 2, 4, 2, 0, 2, 4, 7, 4, 2, 0, 2, 4, 4, -1, 2, 7, 4, 2, 4, 0, -1, 2, 4, 2, 0, 4, 2, 0, -1, -1, 0,
];
const BASS = [0, -1, 0, -1, 4, -1, 3, -1, 0, -1, 2, -1, 4, -1, 0, -1];

class AudioBus {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private raf = 0;
  private nextStep = 0;
  private step = 0;
  private mood: Mood = 'title';
  private side: Side = 'day';
  private filterTarget = 1800;
  private muted = false;
  private started = false;
  private dead = false;
  bpm = 112;

  constructor() {
    this.muted = loadSave().muted;
  }

  unlock(): void {
    if (this.dead) return;
    try {
      if (!this.ctx) this.build();
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
      this.started = true;
      if (!this.raf) this.raf = requestAnimationFrame(this.loop);
    } catch {
      this.dead = true;
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    persistMuted(this.muted);
    this.applyMute();
    return this.muted;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  setMood(mood: Mood): void {
    this.mood = mood;
    if (mood === 'over') this.bpm = 86;
    else if (mood === 'title') this.bpm = 108;
  }

  setSide(side: Side): void {
    this.side = side;
    this.filterTarget = side === 'day' ? 2100 : 820;
  }

  setRunBpm(speed: number): void {
    if (this.mood !== 'run') return;
    this.bpm = 112 + Math.min(28, (speed - 380) * 0.12);
  }

  duck(): void {
    if (!this.musicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.linearRampToValueAtTime(0.05, now + 0.1);
  }

  unduck(): void {
    if (!this.musicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.linearRampToValueAtTime(this.muted ? 0 : 0.9, now + 0.2);
  }

  jump(): void {
    this.tone(300, 0.09, 'square', 0.045, 680);
  }

  /** Rising synth chime and whoosh when a Phase Launch Pad vaults the runner. */
  launch(): void {
    this.tone(392, 0.07, 'square', 0.038, 784);
    this.tone(587, 0.12, 'triangle', 0.042, 1174);
    this.tone(880, 0.16, 'sine', 0.03, 1568);
    this.burst(0.14, 0.042, 2400);
  }

  land(): void {
    this.burst(0.05, 0.04, 280);
  }

  /** Crisp downward whoosh when a Dive-Slam starts. */
  dive(): void {
    this.tone(420, 0.11, 'sawtooth', 0.034, 90);
    this.tone(180, 0.09, 'square', 0.028, 70);
    this.burst(0.1, 0.048, 1600);
  }

  /** Punchy thud when a Dive-Slam hits solid ground. */
  slam(): void {
    this.tone(92, 0.12, 'square', 0.062, 42);
    this.tone(148, 0.08, 'sawtooth', 0.04, 58);
    this.burst(0.09, 0.07, 420);
  }

  /** Extra burst when a Dive-Slam turns a pad into a Super Launch. */
  superLaunch(): void {
    this.tone(330, 0.06, 'square', 0.042, 880);
    this.tone(523, 0.1, 'triangle', 0.046, 1318);
    this.tone(784, 0.14, 'sine', 0.036, 1760);
    this.tone(1174, 0.18, 'sine', 0.028, 2093);
    this.burst(0.16, 0.055, 2800);
  }

  slide(): void {
    this.burst(0.08, 0.035, 500);
  }

  coin(combo: number): void {
    const f = 720 * Math.pow(1.059, Math.min(8, combo));
    this.tone(f, 0.07, 'square', 0.04);
    this.tone(f * 1.5, 0.09, 'triangle', 0.035);
  }

  phase(to: Side): void {
    if (to === 'night') this.tone(560, 0.2, 'sine', 0.07, 160);
    else this.tone(170, 0.2, 'sine', 0.07, 680);
    this.burst(0.1, 0.03, 1800);
  }

  echo(): void {
    this.tone(523, 0.1, 'triangle', 0.05);
    this.tone(659, 0.13, 'triangle', 0.045);
    this.tone(784, 0.16, 'sine', 0.04);
  }

  shell(): void {
    this.tone(494, 0.08, 'triangle', 0.05);
    this.tone(784, 0.16, 'sine', 0.045);
  }

  shellWarn(): void {
    this.tone(988, 0.045, 'square', 0.028);
  }

  shellPop(): void {
    this.tone(720, 0.18, 'sawtooth', 0.04, 70);
    this.burst(0.14, 0.045, 1100);
  }

  shellSmash(): void {
    this.tone(160, 0.07, 'square', 0.05, 70);
    this.tone(523, 0.1, 'triangle', 0.045);
  }

  /** Crisp two-note chirp when a Rift Drone freezes onto a lane. */
  lockOn(world: 'day' | 'night'): void {
    const root = world === 'day' ? 784 : 494;
    this.tone(root, 0.055, 'square', 0.032);
    this.tone(root * 1.5, 0.1, 'sine', 0.04);
    this.burst(0.035, 0.028, 3400);
  }

  droneDash(): void {
    this.tone(210, 0.11, 'sawtooth', 0.028, 74);
    this.burst(0.09, 0.04, 820);
  }

  /** Glass pop when an echo baits a drone into shattering. */
  baitPop(): void {
    this.tone(1174, 0.06, 'square', 0.045, 220);
    this.tone(1568, 0.11, 'triangle', 0.04);
    this.tone(2093, 0.15, 'sine', 0.028);
    this.burst(0.13, 0.065, 2800);
  }

  death(): void {
    this.tone(380, 0.45, 'sawtooth', 0.05, 48);
    this.burst(0.32, 0.06, 360);
  }

  ui(): void {
    this.tone(680, 0.045, 'sine', 0.04);
  }

  miss(): void {
    this.tone(196, 0.1, 'square', 0.028, 120);
  }

  milestone(): void {
    this.tone(880, 0.1, 'triangle', 0.045);
    this.tone(1320, 0.14, 'sine', 0.035);
  }

  private build(): void {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.9;
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 1800;
    this.filter.Q.value = 0.4;
    this.musicGain.connect(this.filter);
    this.filter.connect(this.master);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.85;
    this.sfxGain.connect(this.master);
    const frames = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, frames, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    this.applyMute();
  }

  private applyMute(): void {
    if (!this.master || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.linearRampToValueAtTime(this.muted ? 0 : 0.9, now + 0.05);
  }

  private loop = (): void => {
    this.pump();
    this.raf = requestAnimationFrame(this.loop);
  };

  private pump(): void {
    if (!this.ctx || !this.started || !this.filter) return;
    const freq = this.filter.frequency.value;
    this.filter.frequency.value = freq + (this.filterTarget - freq) * 0.08;
    const now = this.ctx.currentTime;
    const stepDur = 60 / Math.max(60, this.bpm) / 4;
    if (this.nextStep === 0) this.nextStep = now + 0.06;
    let guard = 0;
    while (this.nextStep < now + 0.16 && guard < 8) {
      this.schedule(this.nextStep, this.step);
      this.step = (this.step + 1) % 32;
      this.nextStep += stepDur;
      guard++;
    }
    if (this.nextStep < now - 0.2) this.nextStep = now + 0.06;
  }

  private schedule(time: number, step: number): void {
    if (!this.ctx || !this.musicGain) return;
    if (this.mood === 'over') {
      this.scheduleOver(time, step);
      return;
    }
    const minor = this.side === 'night';
    const leadRoot = this.side === 'day' ? 261.63 : 220;
    const bassRoot = leadRoot / 2;
    const leadDegree = LEAD[step];
    if (leadDegree >= 0) {
      this.playAt(time, degreeFreq(leadRoot, leadDegree, minor), 60 / this.bpm / 3, 'triangle', 0.045);
    }
    if (step % 2 === 0) {
      const bassDegree = BASS[(step / 2) % BASS.length];
      if (bassDegree >= 0) {
        this.playAt(time, degreeFreq(bassRoot, bassDegree, minor), 60 / this.bpm / 2, 'square', 0.03);
      }
    }
    if (step % 2 === 1) this.playNoiseAt(time, 0.03, 0.02, 2400);
  }

  private scheduleOver(time: number, step: number): void {
    if (step % 8 !== 0) return;
    this.playAt(time, 110, 0.4, 'triangle', 0.04);
    this.playAt(time, 164.8, 0.5, 'sine', 0.02);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number): void {
    if (!this.ctx) return;
    this.playAt(this.ctx.currentTime, freq, dur, type, gain, slideTo, true);
  }

  private burst(dur: number, gain: number, freq: number): void {
    if (!this.ctx) return;
    this.playNoiseAt(this.ctx.currentTime, dur, gain, freq);
  }

  private playAt(
    time: number,
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    slideTo?: number,
    sfx = false,
  ): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), time);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), time + dur);
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(sfx ? this.sfxGain : this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playNoiseAt(time: number, dur: number, gain: number, freq: number): void {
    if (!this.ctx || !this.noiseBuf || !this.sfxGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(time);
    src.stop(time + dur + 0.02);
  }
}

function degreeFreq(root: number, degree: number, minor: boolean): number {
  const scale = minor ? MINOR : MAJOR;
  const semi = scale[((degree % 5) + 5) % 5] + Math.floor(degree / 5) * 12;
  return root * Math.pow(2, semi / 12);
}

export const audio = new AudioBus();
