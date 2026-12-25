import Phaser from 'phaser';
import { audio } from '../audio';
import { Backdrop } from '../backdrop';
import {
  BUFFER_MS,
  COARSE,
  COYOTE_MS,
  DIVE_GRAVITY,
  DIVE_V,
  GROUND_Y,
  JUMP_CUT,
  JUMP_V,
  PHASE_CD_MS,
  PROBE,
  SHIELD_MS,
  SHIELD_WARN_MS,
  SLIDE_MIN_MS,
  textStyle,
  VIEW_H,
  VIEW_W,
  type WorldId,
} from '../config';
import { controlName, readInput, type FrameInput, type InputDevice } from '../input';
import { markOnboarded } from '../save';

type StepId = 'jump' | 'slide' | 'phase' | 'shell';
type PieceKind = 'mine' | 'saw' | 'laser' | 'shell';

interface PracticePiece {
  sprite: Phaser.Physics.Arcade.Sprite;
  kind: PieceKind;
  world: WorldId;
  baseY: number;
  slid: boolean;
}

const PRACTICE_SPEED = 190;
const STEPS: StepId[] = ['jump', 'slide', 'phase', 'shell'];
const NEED: Record<StepId, number> = { jump: 2, slide: 2, phase: 2, shell: 1 };
const AHEAD = 620;

// Practice course. Fixed slow speed, no score, no game over.
// A missed obstacle resets the current step. Esc leaves without saving completion.
export class OnboardScene extends Phaser.Scene {
  ready = false;
  step: StepId = 'jump';
  got = 0;
  finished = false;
  world: WorldId = 'day';
  resets = 0;
  speed = PRACTICE_SPEED;
  promptLine = '';
  shieldLeft = 0;
  sliding = false;
  touchVisible = false;
  player!: Phaser.Physics.Arcade.Sprite;
  pieces: PracticePiece[] = [];

  private finishedChoice: 'run' | 'title' = 'run';
  private worldMix = 0;
  private leaving = false;
  private leaveArmed = false;
  private exit: 'title' | 'run' | null = null;
  private recovering = false;
  private failing = false;
  private wait = 0;
  private pending: 'step' | 'mine' | null = null;
  private onGround = true;
  private wasGrounded = true;
  private coyote = COYOTE_MS;
  private jumpBuffer = 0;
  private phaseCd = 0;
  private slideLock = 0;
  private slideWasHeld = false;
  private diving = false;
  private jumpWasHeld = false;
  private prevVy = 0;
  private landTimer = 0;
  private bannerTimer = 0;
  private menuLock = 0;
  private touchJump = false;
  private touchSlide = false;
  private touchPhaseQueued = false;
  private touchJumpPrev = false;
  private mouseWasDown = false;
  private touchSeen = false;
  private floorCursor = -48;
  private floorTiles: Phaser.GameObjects.Sprite[] = [];
  private lastInput: FrameInput | null = null;
  private backdrop!: Backdrop;
  private floors!: Phaser.Physics.Arcade.StaticGroup;
  private hazards!: Phaser.Physics.Arcade.Group;
  private glow!: Phaser.GameObjects.Image;
  private shellAura!: Phaser.GameObjects.Image;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private hud!: Phaser.GameObjects.Container;
  private titleText!: Phaser.GameObjects.Text;
  private promptText!: Phaser.GameObjects.Text;
  private progressText!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private worldText!: Phaser.GameObjects.Text;
  private leaveText!: Phaser.GameObjects.Text;
  private leaveHint!: Phaser.GameObjects.Text;
  private touchRoot!: Phaser.GameObjects.Container;
  private endRoot!: Phaser.GameObjects.Container;
  private endMark!: Phaser.GameObjects.Graphics;
  private endRun!: Phaser.GameObjects.Text;
  private endTitle!: Phaser.GameObjects.Text;
  private endHint!: Phaser.GameObjects.Text;

  constructor() {
    super('Onboard');
  }

  create(): void {
    this.resetState();
    if (this.physics.world?.isPaused) this.physics.world.resume();
    this.cameras.main.setBounds(0, 0, 1e9, VIEW_H);
    this.cameras.main.setBackgroundColor('#071018');
    this.backdrop = new Backdrop(this);
    this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(16).setScrollFactor(0).setAlpha(0.72);

    this.floors = this.physics.add.staticGroup();
    this.hazards = this.physics.add.group({ allowGravity: false, immovable: true });

    this.player = this.physics.add.sprite(240, GROUND_Y, 'runner', 0);
    this.player.setOrigin(0.5, 1).setDepth(12);
    this.player.setCollideWorldBounds(false);
    this.player.setMaxVelocity(900, 1700);
    this.player.setSize(26, 46);
    this.player.setOffset(19, 18);
    this.player.play('run');
    this.glow = this.add
      .image(240, GROUND_Y - 28, 'glow')
      .setDepth(11)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.55)
      .setTint(0xffe08a);
    this.shellAura = this.add
      .image(240, GROUND_Y - 28, 'shell-day')
      .setDepth(12.4)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
    this.dust = this.add.particles(0, 0, 'soft', {
      speed: { min: 20, max: 110 },
      angle: { min: 200, max: 340 },
      scale: { start: 0.55, end: 0 },
      lifespan: 420,
      gravityY: 300,
      tint: [0xffffff, 0xd8ffe8, 0xffe6a8, 0x9af6ff],
      emitting: false,
    });
    this.dust.setDepth(13);

    this.ensureFloor();
    this.physics.add.collider(this.player, this.floors);
    this.physics.add.overlap(this.player, this.hazards, this.onHit, undefined, this);

    this.buildHud();
    this.cameras.main.startFollow(this.player, true, 1, 0, -188, 0);
    this.cameras.main.scrollY = 0;
    this.spawnStep();

    audio.unduck();
    audio.setMood('run');
    audio.setSide('day');
    audio.setRunBpm(this.speed);

    this.events.on(Phaser.Scenes.Events.PRE_UPDATE, this.preStep, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.PRE_UPDATE, this.preStep, this);
      if (this.physics.world?.isPaused) this.physics.world.resume();
    });

    // A key held across the scene change can still look down. Swallow that edge,
    // and don't treat Escape as leave until the course has actually started.
    this.input.keyboard?.resetKeys();
    readInput(this);
    this.time.delayedCall(280, () => {
      this.leaveArmed = true;
    });

    this.ready = true;
    if (PROBE) (window as unknown as { __echo?: OnboardScene }).__echo = this;
  }

  private resetState(): void {
    this.ready = false;
    this.step = 'jump';
    this.got = 0;
    this.finished = false;
    this.finishedChoice = 'run';
    this.world = 'day';
    this.worldMix = 0;
    this.resets = 0;
    this.speed = PRACTICE_SPEED;
    this.promptLine = '';
    this.shieldLeft = 0;
    this.sliding = false;
    this.touchVisible = false;
    this.leaving = false;
    this.leaveArmed = false;
    this.exit = null;
    this.recovering = false;
    this.failing = false;
    this.wait = 0;
    this.pending = null;
    this.pieces = [];
    this.onGround = true;
    this.wasGrounded = true;
    this.coyote = COYOTE_MS;
    this.jumpBuffer = 0;
    this.phaseCd = 0;
    this.slideLock = 0;
    this.slideWasHeld = false;
    this.diving = false;
    this.jumpWasHeld = false;
    this.prevVy = 0;
    this.landTimer = 0;
    this.bannerTimer = 0;
    this.menuLock = 0;
    this.touchJump = false;
    this.touchSlide = false;
    this.touchPhaseQueued = false;
    this.touchJumpPrev = false;
    this.mouseWasDown = false;
    this.touchSeen = false;
    this.floorCursor = -48;
    this.floorTiles = [];
    this.lastInput = null;
  }

  private preStep = (_time: number, delta: number): void => {
    const input = readInput(this);
    this.lastInput = input;
    if (input.mutePressed) {
      audio.toggleMute();
      audio.ui();
    }
    if (this.finished) {
      this.menu(input);
      return;
    }
    if (this.leaving || this.exit) return;
    if (input.pausePressed && this.leaveArmed) {
      this.exit = 'title';
      return;
    }
    this.control(this.withTouch(input), Math.min(34, delta));
  };

  private menu(input: FrameInput): void {
    if (this.leaving || this.exit || this.menuLock > 0) return;
    if (input.nav < 0) this.finishedChoice = 'run';
    else if (input.nav > 0) this.finishedChoice = 'title';
    if (input.pausePressed) this.exit = 'title';
    else if (input.confirmPressed || input.jumpPressed) this.exit = this.finishedChoice;
  }

  private withTouch(input: FrameInput): FrameInput {
    const mouseDown = !this.touchRoot.visible && this.input.activePointer.isDown && !this.input.activePointer.wasTouch;
    const jumpHeld = input.jumpHeld || this.touchJump || mouseDown;
    const jumpPressed = input.jumpPressed || (this.touchJump && !this.touchJumpPrev) || (mouseDown && !this.mouseWasDown);
    this.touchJumpPrev = this.touchJump;
    this.mouseWasDown = mouseDown;
    const phasePressed = input.phasePressed || this.touchPhaseQueued;
    this.touchPhaseQueued = false;
    return {
      ...input,
      jumpHeld,
      jumpPressed,
      slideHeld: input.slideHeld || this.touchSlide,
      phasePressed,
    };
  }

  private control(input: FrameInput, dt: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    this.speed = PRACTICE_SPEED;
    body.setVelocityX(this.speed);
    audio.setRunBpm(this.speed);

    if (input.jumpPressed) this.jumpBuffer = BUFFER_MS;
    else this.jumpBuffer -= dt;

    const canJump = this.onGround || this.coyote > 0;
    if (this.jumpBuffer > 0 && canJump) {
      body.setVelocityY(JUMP_V);
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.onGround = false;
      audio.jump();
      this.dust.explode(6, this.player.x, this.player.y);
    } else if (!this.onGround) {
      this.coyote -= dt;
    }

    if (!input.jumpHeld && this.jumpWasHeld && body.velocity.y < -220) {
      body.setVelocityY(body.velocity.y * JUMP_CUT);
    }
    this.jumpWasHeld = input.jumpHeld;

    const slidePressed = input.slideHeld && !this.slideWasHeld;
    this.slideWasHeld = input.slideHeld;
    if (slidePressed && this.onGround) this.slideLock = SLIDE_MIN_MS;
    if (this.slideLock > 0) this.slideLock -= dt;
    const sliding = this.onGround && (input.slideHeld || this.slideLock > 0) && body.velocity.y >= -10;
    if (sliding !== this.sliding) {
      this.sliding = sliding;
      if (sliding) {
        this.player.setSize(26, 18);
        this.player.setOffset(19, 46);
        audio.slide();
        this.dust.explode(8, this.player.x, this.player.y);
      } else {
        this.player.setSize(26, 46);
        this.player.setOffset(19, 18);
      }
    }
    if (!this.onGround && !this.diving) {
      const fallingHold = input.slideHeld && body.velocity.y > 40;
      if (slidePressed || fallingHold) {
        this.diving = true;
        this.coyote = 0;
        if (body.velocity.y < DIVE_V) body.setVelocityY(DIVE_V);
        audio.dive();
        this.dust.explode(8, this.player.x, this.player.y - 16);
      }
    }
    if (this.diving) {
      if (body.velocity.y < DIVE_V) body.setVelocityY(DIVE_V);
      body.setGravityY(DIVE_GRAVITY);
    } else {
      body.setGravityY(!this.onGround && input.slideHeld && body.velocity.y > 40 ? 2400 : 0);
    }

    if (this.phaseCd > 0) this.phaseCd -= dt;
    if (input.phasePressed && this.phaseCd <= 0) this.phase();
  }

  private phase(): void {
    this.world = this.world === 'day' ? 'night' : 'day';
    this.phaseCd = PHASE_CD_MS;
    audio.phase(this.world);
    audio.setSide(this.world);
    this.flash(this.world === 'night' ? 0x14324a : 0xffe2a8, 0.28);
  }

  update(_time: number, delta: number): void {
    if (this.exit && !this.leaving) {
      const dest = this.exit;
      this.exit = null;
      if (dest === 'run') this.goRun();
      else this.leaveTitle();
      return;
    }
    if (!this.ready || this.leaving) return;
    const dt = Math.min(34, delta);
    if (this.finished) {
      if (this.menuLock > 0) this.menuLock -= dt;
      this.paintEnd();
      this.backdrop.setMix(this.worldMix);
      this.cameras.main.scrollY = 0;
      return;
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const rising = body.velocity.y < -30;
    const grounded = (body.blocked.down || body.touching.down) && !rising;
    if (grounded && !this.wasGrounded && this.diving) {
      this.landTimer = 150;
      this.dust.explode(14, this.player.x, this.player.y);
      audio.slam();
    } else if (grounded && !this.wasGrounded && this.prevVy > 520) {
      this.landTimer = 120;
      this.dust.explode(8, this.player.x, this.player.y);
      audio.land();
    }
    if (grounded) {
      this.coyote = COYOTE_MS;
      this.diving = false;
    }
    this.onGround = grounded;
    this.wasGrounded = grounded;
    this.prevVy = body.velocity.y;
    if (this.landTimer > 0) this.landTimer -= dt;
    if (this.player.y > GROUND_Y + 120) {
      this.player.setY(GROUND_Y);
      body.setVelocityY(0);
      this.onGround = true;
      this.diving = false;
    }

    this.animate(body, grounded);
    this.stepPieces();
    this.noteSlides();
    this.tickShield(dt);
    this.checkPasses();
    this.tickWait(dt);
    this.ensureFloor();
    this.refreshHud(dt);

    const mixGoal = this.world === 'night' ? 1 : 0;
    this.worldMix += (mixGoal - this.worldMix) * 0.18;
    this.backdrop.setMix(this.worldMix);
    this.backdrop.scroll(this.cameras.main.scrollX);
    this.cameras.main.scrollY = 0;
  }

  private animate(body: Phaser.Physics.Arcade.Body, grounded: boolean): void {
    if (this.sliding || !grounded || this.landTimer > 0) {
      this.player.anims.stop();
      const frame = this.sliding ? 8 : !grounded && body.velocity.y < 0 ? 6 : !grounded ? 7 : 9;
      this.player.setFrame(frame);
    } else if (this.player.anims.currentAnim?.key !== 'run' || !this.player.anims.isPlaying) {
      this.player.play('run');
    }
    this.glow.setPosition(this.player.x, this.player.y - 28);
    this.glow.setTint(this.world === 'night' ? 0x9af6ff : 0xffe08a);
    const warn = this.shieldLeft > 0 && this.shieldLeft <= SHIELD_WARN_MS;
    this.shellAura.setVisible(this.shieldLeft > 0);
    this.shellAura.setPosition(this.player.x, this.player.y - 30);
    this.shellAura.setTexture(this.world === 'night' ? 'shell-night' : 'shell-day');
    this.shellAura.setAlpha(warn ? 0.4 + Math.sin(this.time.now / 40) * 0.35 : 0.85);
  }

  private stepPieces(): void {
    const mix = this.worldMix;
    for (const piece of this.pieces) {
      if (!piece.sprite.active) continue;
      let alpha = 1;
      if (piece.world === 'day') alpha = 1 - mix * 0.74;
      else if (piece.world === 'night') alpha = 0.26 + mix * 0.74;
      if (piece.kind === 'laser') alpha *= 0.78 + Math.sin(this.time.now * 0.012 + piece.sprite.x) * 0.22;
      piece.sprite.setAlpha(alpha);
      if (piece.kind === 'saw') piece.sprite.rotation += 0.14;
      if (piece.kind === 'shell') piece.sprite.y = piece.baseY + Math.sin(this.time.now / 180 + piece.sprite.x) * 5;
    }
  }

  private noteSlides(): void {
    for (const piece of this.pieces) {
      if (piece.kind === 'saw' && this.sliding && Math.abs(this.player.x - piece.sprite.x) < 42) piece.slid = true;
    }
  }

  private tickShield(dt: number): void {
    if (this.shieldLeft <= 0 || this.recovering || this.finished) return;
    const before = this.shieldLeft;
    this.shieldLeft = Math.max(0, this.shieldLeft - dt);
    if (before > SHIELD_WARN_MS && this.shieldLeft <= SHIELD_WARN_MS && this.shieldLeft > 0) audio.shellWarn();
    if (before > 0 && this.shieldLeft === 0 && this.step === 'shell') {
      audio.shellPop();
      this.softRetry('The shell popped. Grab it again.');
    }
  }

  private checkPasses(): void {
    if (this.recovering || this.finished || this.failing) return;
    for (const piece of [...this.pieces]) {
      if (this.player.x < piece.sprite.x + 46) continue;
      if (piece.kind === 'shell') {
        this.softRetry('Phase into the ring.');
        return;
      }
      if (piece.kind === 'saw') {
        if (piece.slid) this.succeed();
        else this.softRetry('Slide under the saw.');
        return;
      }
      if (piece.kind === 'laser') {
        if (this.world !== piece.world) this.succeed();
        else this.fail();
        return;
      }
      if (piece.kind === 'mine') {
        if (this.step === 'shell') {
          if (this.shieldLeft > 0) {
            this.drop(piece);
            this.say('Smash the mine.');
            this.recovering = true;
            this.wait = 220;
            this.pending = 'mine';
          } else this.fail();
        } else this.succeed();
        return;
      }
    }
  }

  private tickWait(dt: number): void {
    if (this.wait <= 0 || !this.pending) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const kind = this.pending;
    this.pending = null;
    if (kind === 'mine') this.spawnMineOnly();
    else this.spawnStep();
  }

  private onHit = (_player: unknown, obj: unknown): void => {
    if (this.recovering || this.finished || this.failing || this.leaving) return;
    const sprite = obj as Phaser.Physics.Arcade.Sprite;
    const piece = this.pieces.find((p) => p.sprite === sprite);
    if (!piece) return;
    const solid = piece.world === 'both' || piece.world === this.world;
    if (piece.kind === 'shell') {
      if (!solid) return;
      this.shieldLeft = SHIELD_MS;
      audio.shell();
      this.say('Shell up.');
      this.drop(piece);
      return;
    }
    if (piece.kind === 'saw') {
      if (this.sliding) {
        piece.slid = true;
        return;
      }
      if (solid) this.fail();
      return;
    }
    if (piece.kind === 'mine' && this.shieldLeft > 0) {
      audio.shellSmash();
      this.drop(piece);
      this.shieldLeft = 0;
      this.succeed();
      return;
    }
    if (solid) this.fail();
  };

  private fail(): void {
    if (this.recovering || this.finished || this.failing) return;
    this.failing = true;
    this.recovering = true;
    this.got = 0;
    this.shieldLeft = 0;
    this.resets += 1;
    audio.miss();
    this.flash(0xff6b6b, 0.22);
    this.say('Again.');
    this.clearPieces();
    this.wait = 680;
    this.pending = 'step';
  }

  private softRetry(msg: string): void {
    if (this.recovering || this.finished || this.failing) return;
    this.recovering = true;
    this.say(msg);
    audio.ui();
    this.clearPieces();
    this.wait = 560;
    this.pending = 'step';
  }

  private succeed(): void {
    if (this.recovering || this.finished) return;
    this.recovering = true;
    this.clearPieces();
    this.got += 1;
    if (this.got >= NEED[this.step]) {
      const next = STEPS.indexOf(this.step) + 1;
      if (next >= STEPS.length) {
        this.finish();
        return;
      }
      this.step = STEPS[next];
      this.got = 0;
      audio.milestone();
      this.say(this.step.toUpperCase());
    } else audio.ui();
    this.wait = 520;
    this.pending = 'step';
  }

  private finish(): void {
    this.finished = true;
    this.finishedChoice = 'run';
    this.menuLock = 480;
    this.shieldLeft = 0;
    this.clearPieces();
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.setAllowGravity(false);
    body.enable = false;
    markOnboarded();
    audio.milestone();
    this.endRoot.setVisible(true);
    this.touchRoot.setVisible(false);
    this.touchVisible = false;
    this.leaveText.setVisible(false);
    this.leaveText.disableInteractive();
    this.leaveHint.setVisible(false);
    this.banner.setVisible(false);
    this.promptText.setVisible(false);
    this.progressText.setVisible(false);
    this.titleText.setVisible(false);
  }

  private spawnStep(): void {
    this.failing = false;
    this.recovering = false;
    const x = this.player.x + AHEAD;
    if (this.step === 'jump') this.spawnMine(x, 'both');
    else if (this.step === 'slide') this.spawnSaw(x);
    else if (this.step === 'phase') this.spawnLaser(x, this.world);
    else {
      const shellWorld: WorldId = this.world === 'day' ? 'night' : 'day';
      this.spawnShell(x, shellWorld);
      this.spawnMine(x + 300, 'both');
    }
  }

  private spawnMineOnly(): void {
    this.shieldLeft = Math.max(this.shieldLeft, SHIELD_MS);
    this.spawnMine(this.player.x + 460, 'both');
    this.failing = false;
    this.recovering = false;
  }

  private spawnMine(x: number, world: WorldId): void {
    const y = GROUND_Y - 20;
    const key = world === 'night' ? 'mine-night' : world === 'day' ? 'mine-day' : 'mine-both';
    const sprite = this.hazard(x, y, key);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(15, 5, 5);
    this.pieces.push({ sprite, kind: 'mine', world, baseY: y, slid: false });
  }

  private spawnSaw(x: number): void {
    const y = GROUND_Y - 50;
    const sprite = this.hazard(x, y, 'saw');
    sprite.setTint(0xffc14a);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(16, 6, 6);
    this.pieces.push({ sprite, kind: 'saw', world: 'both', baseY: y, slid: false });
  }

  private spawnLaser(x: number, world: WorldId): void {
    const y = GROUND_Y - 170;
    const sprite = this.hazard(x, y, 'laser');
    sprite.setTint(world === 'night' ? 0x9af6ff : 0xffe08a);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(22, 340);
    body.setOffset(13, 0);
    this.pieces.push({ sprite, kind: 'laser', world, baseY: y, slid: false });
  }

  private spawnShell(x: number, world: WorldId): void {
    const y = GROUND_Y - 100;
    const sprite = this.hazard(x, y, world === 'night' ? 'shell-night' : 'shell-day');
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(16, 8, 8);
    this.pieces.push({ sprite, kind: 'shell', world, baseY: y, slid: false });
  }

  private hazard(x: number, y: number, key: string): Phaser.Physics.Arcade.Sprite {
    const sprite = this.hazards.create(x, y, key) as Phaser.Physics.Arcade.Sprite;
    sprite.setImmovable(true);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    sprite.setDepth(8);
    return sprite;
  }

  private drop(piece: PracticePiece): void {
    piece.sprite.disableBody(true, true);
    piece.sprite.setVisible(false);
    this.pieces = this.pieces.filter((p) => p !== piece);
    this.time.delayedCall(0, () => {
      if (piece.sprite.scene) piece.sprite.destroy();
    });
  }

  private clearPieces(): void {
    const doomed = this.pieces.slice();
    this.pieces = [];
    for (const piece of doomed) this.drop(piece);
  }

  private ensureFloor(): void {
    const need = this.player.x + 960;
    while (this.floorCursor < need) {
      const tile = this.floors.create(this.floorCursor, GROUND_Y, 'ground-hills-both-0') as Phaser.Physics.Arcade.Sprite;
      tile.setOrigin(0, 0);
      tile.refreshBody();
      tile.setDepth(6);
      this.floorTiles.push(tile);
      this.floorCursor += 48;
    }
    const left = this.cameras.main.scrollX - 240;
    this.floorTiles = this.floorTiles.filter((tile) => {
      if (tile.x >= left) return true;
      tile.destroy();
      return false;
    });
  }

  private buildHud(): void {
    this.hud = this.add.container(0, 0).setDepth(30).setScrollFactor(0);
    this.worldText = this.add.text(24, 18, 'DAY', textStyle(16, '#ffe08a', true));
    this.leaveText = this.add.text(VIEW_W - 24, 16, 'LEAVE', textStyle(16, '#fff8ee', true)).setOrigin(1, 0);
    this.leaveText.setInteractive({ useHandCursor: true });
    this.leaveText.on('pointerdown', () => {
      this.exit = 'title';
    });
    this.leaveHint = this.add.text(VIEW_W - 24, 40, '', textStyle(13, '#d5fff2')).setOrigin(1, 0);
    this.titleText = this.add.text(VIEW_W / 2, 58, 'PRACTICE  ·  JUMP', textStyle(22, '#ffe08a', true)).setOrigin(0.5);
    this.promptText = this.add.text(VIEW_W / 2, 98, '', textStyle(20, '#fff8ee', true)).setOrigin(0.5);
    this.progressText = this.add.text(VIEW_W / 2, 134, '0 / 2', textStyle(16, '#c9fff2')).setOrigin(0.5);
    this.banner = this.add.text(VIEW_W / 2, 176, '', textStyle(18, '#fff8ee', true)).setOrigin(0.5).setAlpha(0);
    this.hud.add([this.worldText, this.leaveText, this.leaveHint, this.titleText, this.promptText, this.progressText, this.banner]);

    this.touchRoot = this.add.container(0, 0).setVisible(COARSE);
    const phaseBtn = this.touchButton(18, 424, 168, 96, 'PHASE');
    const slideBtn = this.touchButton(396, 456, 168, 68, 'SLIDE');
    const jumpBtn = this.touchButton(774, 424, 168, 96, 'JUMP');
    phaseBtn.on('pointerdown', () => {
      this.touchPhaseQueued = true;
    });
    const hold = (btn: Phaser.GameObjects.Rectangle, set: (v: boolean) => void) => {
      btn.on('pointerdown', () => set(true));
      btn.on('pointerup', () => set(false));
      btn.on('pointerupoutside', () => set(false));
    };
    hold(slideBtn, (v) => {
      this.touchSlide = v;
    });
    hold(jumpBtn, (v) => {
      this.touchJump = v;
    });
    this.hud.add(this.touchRoot);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.wasTouch) this.touchSeen = true;
    });

    this.endRoot = this.add.container(0, 0).setVisible(false);
    const dim = this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x071018, 0.78);
    const ready = this.add.text(VIEW_W / 2, 120, "YOU'RE READY", textStyle(42, '#fff8ee', true)).setOrigin(0.5);
    const note = this.add
      .text(VIEW_W / 2, 176, 'Practice does not score. A real run still starts easy.', textStyle(16, '#c9fff2'))
      .setOrigin(0.5);
    this.endMark = this.add.graphics();
    this.endRun = this.endButton(250, 'RUN', 'run');
    this.endTitle = this.endButton(318, 'TITLE', 'title');
    this.endHint = this.add.text(VIEW_W / 2, 390, '', textStyle(15, '#d5fff2')).setOrigin(0.5);
    this.endRoot.add([dim, ready, note, this.endMark, this.endRun, this.endTitle, this.endHint]);
    this.hud.add(this.endRoot);
  }

  private endButton(y: number, label: string, choice: 'run' | 'title'): Phaser.GameObjects.Text {
    const text = this.add.text(VIEW_W / 2, y, label, textStyle(28, '#fff8ee', true)).setOrigin(0.5);
    text.setInteractive({ useHandCursor: true });
    text.on('pointerdown', () => {
      if (!this.finished || this.leaving) return;
      this.finishedChoice = choice;
      this.exit = choice;
    });
    return text;
  }

  private touchButton(x: number, y: number, w: number, h: number, label: string): Phaser.GameObjects.Rectangle {
    const rect = this.add.rectangle(x, y, w, h, 0x071018, 0.4).setOrigin(0).setStrokeStyle(2, 0xffffff, 0.45);
    rect.setInteractive();
    const text = this.add.text(x + w / 2, y + h / 2, label, textStyle(16, '#fff8ee', true)).setOrigin(0.5);
    this.touchRoot.add([rect, text]);
    return rect;
  }

  private refreshHud(dt: number): void {
    const which = this.lastInput?.device ?? 'keyboard';
    if (which === 'touch') this.touchSeen = true;
    this.touchVisible = COARSE || this.touchSeen || which === 'touch';
    if (!this.finished) this.touchRoot.setVisible(this.touchVisible);
    this.promptLine = this.lessonLine(which);
    this.promptText.setText(this.promptLine);
    this.titleText.setText(`PRACTICE  ·  ${this.step.toUpperCase()}`);
    this.progressText.setText(this.step === 'shell' ? (this.shieldLeft > 0 ? 'Shell up. Smash the mine.' : 'Grab the ring, then smash.') : `${this.got} / ${NEED[this.step]}`);
    const night = this.world === 'night';
    this.worldText.setText(night ? 'NIGHT' : 'DAY');
    this.worldText.setColor(night ? '#9af6ff' : '#ffe08a');
    this.leaveHint.setText(which === 'touch' ? '' : which === 'gamepad' ? 'START leaves' : 'ESC leaves');
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      this.banner.setAlpha(Math.min(1, this.bannerTimer / 280));
    }
  }

  private paintEnd(): void {
    const which = this.lastInput?.device ?? 'keyboard';
    this.endHint.setText(
      which === 'touch' ? 'Tap RUN or TITLE' : which === 'gamepad' ? 'A runs     START returns to the title' : 'SPACE runs     ESC returns to the title',
    );
    this.endRun.setColor(this.finishedChoice === 'run' ? '#ffe08a' : '#d5fff2');
    this.endTitle.setColor(this.finishedChoice === 'title' ? '#ffe08a' : '#fff8ee');
    this.endRun.setScale(this.finishedChoice === 'run' ? 1.06 : 1);
    this.endTitle.setScale(this.finishedChoice === 'title' ? 1.06 : 1);
    const y = this.finishedChoice === 'run' ? 250 : 318;
    this.endMark.clear();
    this.endMark.fillStyle(0xffe08a, 0.14);
    this.endMark.fillRoundedRect(VIEW_W / 2 - 160, y - 26, 320, 52, 14);
    this.endMark.lineStyle(2, 0xffe08a, 0.85);
    this.endMark.strokeRoundedRect(VIEW_W / 2 - 160, y - 26, 320, 52, 14);
  }

  private lessonLine(which: InputDevice): string {
    const jump = controlName('jump', which);
    const slide = controlName('slide', which);
    const phase = controlName('phase', which);
    if (this.step === 'jump') return which === 'touch' ? 'JUMP hops the mine.' : `${jump} jumps. Hop the mine.`;
    if (this.step === 'slide') return which === 'touch' ? 'SLIDE ducks the saw.' : `${slide} slides. Duck the saw.`;
    if (this.step === 'phase') return `${phase} swaps worlds. Ghost the gate.`;
    return `${phase} into the ring, then smash the mine.`;
  }

  private say(msg: string): void {
    this.banner.setText(msg);
    this.banner.setAlpha(1);
    this.bannerTimer = 1500;
  }

  private flash(color: number, alpha: number): void {
    const rect = this.add.rectangle(0, 0, VIEW_W, VIEW_H, color, 1).setOrigin(0).setScrollFactor(0).setDepth(28).setAlpha(alpha);
    this.tweens.add({
      targets: rect,
      alpha: 0,
      duration: 220,
      onComplete: () => rect.destroy(),
    });
  }

  private goRun(): void {
    if (this.leaving) return;
    this.leaving = true;
    audio.ui();
    this.scene.start('Game');
  }

  private leaveTitle(): void {
    if (this.leaving) return;
    this.leaving = true;
    audio.ui();
    audio.setMood('title');
    this.scene.start('Title');
  }
}
