import Phaser from 'phaser';
import { audio } from '../audio';
import { BIOMES } from '../art';
import { Backdrop } from '../backdrop';
import {
  BASE_SPEED,
  chunkPace,
  biomeIndexFor,
  BUFFER_MS,
  CELL,
  COYOTE_MS,
  comboName,
  DEBUG,
  PROBE,
  ECHO_LIFE_MS,
  formatNum,
  GROUND_Y,
  JUMP_CUT,
  JUMP_V,
  MAX_COMBO,
  MAX_SPEED,
  runSpeed,
  START_SPEED,
  PHASE_CD_MS,
  COARSE,
  REDUCE_MOTION,
  SHIELD_MS,
  SHIELD_WARN_MS,
  SLIDE_MIN_MS,
  SLIP_MS,
  textStyle,
  tierFor,
  VIEW_H,
  VIEW_W,
  type RunResult,
  type WorldId,
} from '../config';
import { chunkById, pickChunk, TUTORIAL_IDS, type Chunk, type Piece } from '../chunks';
import { adaptHint, openingHint, readInput, type FrameInput } from '../input';
import { commitRun, loadSave } from '../save';

interface Prop {
  sprite: Phaser.GameObjects.Sprite;
  world: WorldId;
  kind: 'floor' | 'coin' | 'mine' | 'saw' | 'laser' | 'bob' | 'drop' | 'deco' | 'shield';
  baseY: number;
}

interface SpawnedChunk {
  x: number;
  hint?: string;
  shown: boolean;
}

function worldTint(world: WorldId): number {
  if (world === 'day') return 0xffd56a;
  if (world === 'night') return 0x9af6ff;
  return 0xffffff;
}

export class GameScene extends Phaser.Scene {
  private backdrop!: Backdrop;
  private player!: Phaser.Physics.Arcade.Sprite;
  private visual!: Phaser.GameObjects.Image;
  private glow!: Phaser.GameObjects.Image;
  private shellAura!: Phaser.GameObjects.Image;
  private echo!: Phaser.Physics.Arcade.Sprite;
  private floors!: Phaser.Physics.Arcade.StaticGroup;
  private hazards!: Phaser.Physics.Arcade.Group;
  private coinGroup!: Phaser.Physics.Arcade.Group;
  private shells!: Phaser.Physics.Arcade.Group;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private ribbon!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Container;
  private scoreText!: Phaser.GameObjects.Text;
  private metaText!: Phaser.GameObjects.Text;
  private bestText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private worldText!: Phaser.GameObjects.Text;
  private muteText!: Phaser.GameObjects.Text;
  private cdGfx!: Phaser.GameObjects.Graphics;
  private flashRect!: Phaser.GameObjects.Rectangle;
  private pauseRoot!: Phaser.GameObjects.Container;
  private touchRoot!: Phaser.GameObjects.Container;
  private speedLines!: Phaser.GameObjects.TileSprite;
  private props: Prop[] = [];
  private trash: Phaser.GameObjects.Sprite[] = [];
  private spawned: SpawnedChunk[] = [];
  private trailX = new Array<number>(18).fill(0);
  private trailY = new Array<number>(18).fill(0);
  private trailC = new Array<number>(18).fill(0xffe08a);
  private trailN = 0;
  private trailI = 0;

  private world: WorldId = 'day';
  private worldMix = 0;
  private alive = true;
  private paused = false;
  private startX = 0;
  private meters = 0;
  private coinCount = 0;
  private echoes = 0;
  private combo = 1;
  private maxCombo = 1;
  private comboTimer = 0;
  private coinPoints = 0;
  private echoPoints = 0;
  private shellPoints = 0;
  private shieldLeft = 0;
  private shieldTick = 0;
  private best = 0;
  private surpassed = false;
  private biome = 0;
  private speed = START_SPEED;
  private cursorX = 0;
  private tutorial = 0;
  private onboarded = false;
  private lastChunk = '';
  private sinceRelief = 0;
  private coyote = COYOTE_MS;
  private jumpBuffer = 0;
  private onGround = true;
  private wasGrounded = true;
  private prevVy = 0;
  private jumpWasHeld = false;
  private slideLock = 0;
  private sliding = false;
  private slideWasHeld = false;
  private phaseCd = 0;
  private slipLeft = 0;
  private echoLife = 0;
  private echoWorld: WorldId = 'day';
  private landTimer = 0;
  private squashX = 1;
  private squashY = 1;
  private dustTimer = 0;
  private hintTimer = 0;
  private bannerTimer = 0;
  private runTime = 0;
  private marks = 0;
  private hitUntil = 0;
  private touchJump = false;
  private touchSlide = false;
  private touchPhaseQueued = false;
  private touchJumpPrev = false;
  private mouseWasDown = false;
  private ended = false;
  lastInput: FrameInput | null = null;

  constructor() {
    super('Game');
  }

  create(): void {
    this.resetRun();
    if (this.physics.world?.isPaused) this.physics.world.resume();
    this.cameras.main.setBounds(0, 0, 1e9, VIEW_H);
    this.cameras.main.setBackgroundColor('#071018');
    this.backdrop = new Backdrop(this);
    this.speedLines = this.add.tileSprite(0, 0, VIEW_W, VIEW_H, 'lines').setOrigin(0).setDepth(14).setScrollFactor(0).setAlpha(0);
    this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(16).setScrollFactor(0).setAlpha(0.72);

    this.floors = this.physics.add.staticGroup();
    this.hazards = this.physics.add.group({ allowGravity: false, immovable: true });
    this.coinGroup = this.physics.add.group({ allowGravity: false, immovable: true });
    this.shells = this.physics.add.group({ allowGravity: false, immovable: true });

    this.player = this.physics.add.sprite(200, GROUND_Y, 'runner', 0);
    this.player.setOrigin(0.5, 1).setAlpha(0).setDepth(11);
    this.player.setCollideWorldBounds(false);
    this.player.setMaxVelocity(900, 1700);
    this.player.setSize(26, 46);
    this.player.setOffset(19, 18);
    this.player.setData('world', 'day');
    this.player.play('run');

    this.visual = this.add.image(200, GROUND_Y, 'runner', 0).setOrigin(0.5, 1).setDepth(12);
    this.glow = this.add.image(200, GROUND_Y - 28, 'glow').setDepth(11).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55).setTint(0xffe08a);
    this.shellAura = this.add
      .image(200, GROUND_Y - 28, 'shell-day')
      .setDepth(12.4)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
    this.echo = this.physics.add.sprite(-800, -400, 'runner', 0);
    this.echo.setOrigin(0.5, 1).setDepth(10).setVisible(false).setActive(false);
    this.echo.setSize(26, 46);
    this.echo.setOffset(19, 18);
    const echoBody = this.echo.body as Phaser.Physics.Arcade.Body;
    echoBody.enable = false;
    echoBody.setAllowGravity(true);

    this.ribbon = this.add.graphics().setDepth(9);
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

    this.physics.add.collider(this.player, this.floors, undefined, this.canStand, this);
    this.physics.add.collider(this.echo, this.floors, undefined, this.canStand, this);
    this.physics.add.overlap(this.player, this.hazards, this.onPlayerHazard, undefined, this);
    this.physics.add.overlap(this.echo, this.hazards, this.onEchoHazard, undefined, this);
    this.physics.add.overlap(this.player, this.coinGroup, this.onPlayerCoin, undefined, this);
    this.physics.add.overlap(this.echo, this.coinGroup, this.onEchoCoin, undefined, this);
    this.physics.add.overlap(this.player, this.shells, this.onPlayerShell, undefined, this);
    this.physics.add.overlap(this.echo, this.shells, this.onEchoShell, undefined, this);
    this.physics.add.collider(this.hazards, this.floors, this.onHazardLand, this.shouldLandHazard, this);

    this.buildHud();
    while (this.cursorX < 1700) this.spawnNext();

    // Negative offset keeps the runner on the left so the course stays in view.
    // followOffset is subtracted from the target before the camera centers.
    this.cameras.main.startFollow(this.player, true, 1, 0, -188, 0);
    this.cameras.main.scrollY = 0;

    audio.unduck();
    audio.setMood('run');
    audio.setSide('day');
    audio.setRunBpm(this.speed);

    this.events.on(Phaser.Scenes.Events.PRE_UPDATE, this.preStep, this);
    this.events.on(Phaser.Scenes.Events.PRE_RENDER, this.pinHud, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.PRE_UPDATE, this.preStep, this);
      this.events.off(Phaser.Scenes.Events.PRE_RENDER, this.pinHud, this);
      if (this.physics.world?.isPaused) this.physics.world.resume();
      this.tweens.timeScale = 1;
      this.anims.globalTimeScale = 1;
    });

    if (this.onboarded) this.showBanner('Easy start.');

    if (DEBUG || PROBE) {
      (window as unknown as { __echo?: GameScene }).__echo = this;
    }
  }

  private resetRun(): void {
    this.world = 'day';
    this.worldMix = 0;
    this.alive = true;
    this.paused = false;
    this.ended = false;
    this.startX = 200;
    this.meters = 0;
    this.coinCount = 0;
    this.echoes = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.coinPoints = 0;
    this.echoPoints = 0;
    this.shellPoints = 0;
    this.shieldLeft = 0;
    this.shieldTick = 0;
    this.shieldTick = 0;
    this.best = loadSave().best;
    this.surpassed = false;
    this.biome = 0;
    this.speed = START_SPEED;
    this.cursorX = 0;
    this.onboarded = loadSave().onboarded;
    this.tutorial = this.onboarded ? TUTORIAL_IDS.length : 0;
    this.lastChunk = '';
    this.sinceRelief = 0;
    this.coyote = COYOTE_MS;
    this.jumpBuffer = 0;
    this.onGround = true;
    this.wasGrounded = true;
    this.prevVy = 0;
    this.jumpWasHeld = false;
    this.slideLock = 0;
    this.sliding = false;
    this.slideWasHeld = false;
    this.phaseCd = 0;
    this.slipLeft = 0;
    this.echoLife = 0;
    this.landTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.dustTimer = 0;
    this.hintTimer = 0;
    this.bannerTimer = 0;
    this.runTime = 0;
    this.marks = 0;
    this.hitUntil = 0;
    this.touchJump = false;
    this.touchSlide = false;
    this.touchPhaseQueued = false;
    this.touchJumpPrev = false;
    this.mouseWasDown = false;
    this.props = [];
    this.trash = [];
    this.spawned = [];
    this.trailN = 0;
    this.trailI = 0;
  }

  private preStep = (_time: number, delta: number): void => {
    const dt = Math.min(34, delta);
    const input = readInput(this);
    this.lastInput = input;
    if (input.mutePressed) audio.toggleMute();
    if (input.pausePressed && this.alive && !this.ended) this.setPaused(!this.paused);
    // Arcade World's step loop divides by timeScale, so 0 freezes the tab.
    // Pausing the world skips the step instead.
    const frozen = performance.now() < this.hitUntil || this.paused;
    const world = this.physics.world;
    if (world) {
      if (frozen && !world.isPaused) world.pause();
      else if (!frozen && world.isPaused) world.resume();
    }
    this.tweens.timeScale = frozen ? 0 : 1;
    this.anims.globalTimeScale = frozen ? 0 : 1;
    if (this.paused || frozen || !this.alive || this.ended) return;
    this.control(this.withTouch(input), dt);
  };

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
    this.player.setData('world', this.world);
    this.speed = runSpeed(this.meters);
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
    body.setGravityY(!this.onGround && input.slideHeld && body.velocity.y > 40 ? 2400 : 0);

    if (this.phaseCd > 0) this.phaseCd -= dt;
    if (this.slipLeft > 0) this.slipLeft -= dt;
    if (input.phasePressed && this.phaseCd <= 0) this.phase();
  }

  private phase(): void {
    const from = this.world;
    this.world = from === 'day' ? 'night' : 'day';
    this.player.setData('world', this.world);
    this.phaseCd = PHASE_CD_MS;
    this.slipLeft = SLIP_MS;
    this.spawnEcho(from);
    audio.phase(this.world);
    audio.setSide(this.world);
    this.flash(this.world === 'night' ? 0x7ef0ff : 0xffe08a, 0.32);
    this.shake(90, 0.0045);
    this.chromatic();
    this.dust.explode(16, this.player.x, this.player.y - 24);
  }

  private spawnEcho(world: WorldId): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    this.echoWorld = world;
    this.echoLife = ECHO_LIFE_MS;
    this.echo.setPosition(this.player.x, this.player.y);
    this.echo.setData('world', world);
    this.echo.setActive(true).setVisible(true).setAlpha(0.5);
    this.echo.setTint(worldTint(world));
    this.echo.setFrame(this.visual.frame.name);
    const echoBody = this.echo.body as Phaser.Physics.Arcade.Body;
    echoBody.enable = true;
    echoBody.reset(this.player.x, this.player.y);
    echoBody.setAllowGravity(true);
    echoBody.setVelocity(this.speed, body.velocity.y);
  }

  private dismissEcho(): void {
    this.echoLife = 0;
    this.echo.setActive(false).setVisible(false);
    const body = this.echo.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.setVelocity(0, 0);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(34, delta);
    if (!this.alive || this.ended) return;
    if (performance.now() < this.hitUntil || this.paused) return;
    this.afterPhysics(dt);
  }

  private afterPhysics(dt: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const rising = body.velocity.y < -30;
    const grounded = (body.blocked.down || body.touching.down) && !rising;
    if (grounded && !this.wasGrounded && this.prevVy > 520) {
      this.landTimer = 120;
      this.dust.explode(8, this.player.x, this.player.y);
      audio.land();
      this.shake(55, 0.0025);
    }
    if (grounded) this.coyote = COYOTE_MS;
    this.onGround = grounded;
    this.wasGrounded = grounded;
    this.prevVy = body.velocity.y;

    this.runTime += dt;
    this.tickShield(dt);
    this.meters = Math.max(0, (this.player.x - this.startX) / 46);
    const hundred = Math.floor(this.meters / 100);
    if (hundred > this.marks) {
      this.marks = hundred;
      this.showBanner(`${hundred * 100} M`);
      audio.milestone();
    }
    const nextBiome = biomeIndexFor(this.meters);
    if (nextBiome !== this.biome) {
      this.biome = nextBiome;
      this.backdrop.setBiome(nextBiome);
      this.showBanner(BIOMES[nextBiome].name);
    }
    const total = this.totalScore();
    if (!this.surpassed && this.best > 0 && total > this.best) {
      this.surpassed = true;
      this.showBanner('NEW BEST');
      audio.milestone();
    }

    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo -= 1;
        this.comboTimer = 650;
      }
    }
    if (this.landTimer > 0) this.landTimer -= dt;

    this.animatePlayer(body, grounded);
    this.stepEcho(dt);
    this.stepProps();
    this.pushTrail();
    this.drawTrail();

    while (this.cursorX < this.player.x + 1500) this.spawnNext();
    this.recycle();
    this.flushTrash();
    this.updateHud(dt);
    this.backdrop.setMix(this.worldMix);
    this.backdrop.scroll(this.cameras.main.scrollX);
    this.cameras.main.scrollY = 0;
    this.speedLines.tilePositionX += dt * 0.9;
    this.speedLines.setAlpha(Math.max(0, (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * 0.35);

    if (this.biome === 3) {
      if (Math.random() < dt * 0.00015) this.flash(0xf0e6ff, 0.22);
    }

    if (this.player.y > VIEW_H + 70 || this.player.x < this.cameras.main.scrollX - 30) this.kill();

    for (const chunk of this.spawned) {
      if (!chunk.shown && chunk.hint && this.player.x > chunk.x + 24) {
        chunk.shown = true;
        this.showHint(chunk.hint);
      }
    }
  }

  private animatePlayer(body: Phaser.Physics.Arcade.Body, grounded: boolean): void {
    if (this.sliding) this.player.setFrame(8);
    else if (!grounded && body.velocity.y < 0) this.player.setFrame(6);
    else if (!grounded) this.player.setFrame(7);
    else if (this.landTimer > 0) this.player.setFrame(9);
    else {
      if (this.player.anims.currentAnim?.key !== 'run' || !this.player.anims.isPlaying) this.player.play('run');
      this.player.anims.timeScale = Phaser.Math.Clamp(this.speed / BASE_SPEED, 0.62, 1.7);
    }
    this.visual.setPosition(this.player.x, this.player.y);
    this.visual.setFrame(this.player.frame.name);
    const targetX = this.sliding ? 1.16 : !grounded && body.velocity.y < 0 ? 0.86 : this.landTimer > 0 ? 1.22 : 1;
    const targetY = this.sliding ? 0.8 : !grounded && body.velocity.y < 0 ? 1.16 : this.landTimer > 0 ? 0.76 : 1;
    this.squashX += (targetX - this.squashX) * 0.35;
    this.squashY += (targetY - this.squashY) * 0.35;
    this.visual.setScale(this.squashX, this.squashY);
    this.glow.setPosition(this.visual.x, this.visual.y - 28);
    this.glow.setTint(this.world === 'day' ? 0xffe08a : 0x9af6ff);
    this.placeShellAura();
    const mixGoal = this.world === 'night' ? 1 : 0;
    this.worldMix += (mixGoal - this.worldMix) * 0.18;

    this.dustTimer -= 16;
    if (grounded && !this.sliding && this.dustTimer <= 0) {
      this.dustTimer = 46;
      this.dust.emitParticleAt(this.player.x - 14, this.player.y - 2, 1);
    }
  }

  private stepEcho(dt: number): void {
    if (this.echoLife <= 0) return;
    this.echoLife -= dt;
    const body = this.echo.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(this.speed);
    const fade = Math.min(1, this.echoLife / 160);
    this.echo.setAlpha(0.48 * fade);
    const echoGround = body.blocked.down || body.touching.down;
    this.echo.setFrame(echoGround ? this.player.frame.name : 6);
    if (this.echoLife <= 0 || this.echo.y > VIEW_H + 80) this.dismissEcho();
  }

  private stepProps(): void {
    const time = this.time.now;
    for (const prop of this.props) {
      if (!prop.sprite.active || prop.sprite.getData('gone')) continue;
      const mix = this.worldMix;
      let alpha = 1;
      if (prop.world === 'day') alpha = 1 - mix * 0.74;
      else if (prop.world === 'night') alpha = 0.26 + mix * 0.74;
      if (prop.kind === 'laser') alpha *= 0.78 + Math.sin(time * 0.012 + prop.sprite.x) * 0.22;
      prop.sprite.setAlpha(alpha);

      if (prop.kind === 'coin') {
        prop.sprite.setFrame(Math.floor(time / 130 + prop.sprite.x) % 4);
        this.magnet(prop);
        const y = prop.baseY + Math.sin(time / 200 + prop.sprite.x) * 4;
        prop.sprite.y = y;
        (prop.sprite.body as Phaser.Physics.Arcade.Body).reset(prop.sprite.x, y);
      } else if (prop.kind === 'bob') {
        const y = prop.baseY + Math.sin(time / 250 + prop.sprite.x * 0.02) * 26;
        prop.sprite.y = y;
        (prop.sprite.body as Phaser.Physics.Arcade.Body).reset(prop.sprite.x, y);
      } else if (prop.kind === 'drop' && !prop.sprite.getData('falling')) {
        const y = prop.baseY + Math.sin(time / 180 + prop.sprite.x) * 6;
        prop.sprite.y = y;
        (prop.sprite.body as Phaser.Physics.Arcade.Body).reset(prop.sprite.x, y);
        if (this.player.x > prop.sprite.x - 200) {
          prop.sprite.setData('falling', true);
          const body = prop.sprite.body as Phaser.Physics.Arcade.Body;
          body.setImmovable(false);
          body.setAllowGravity(true);
        }
      } else if (prop.kind === 'saw') {
        prop.sprite.rotation += 0.012;
      } else if (prop.kind === 'shield') {
        prop.sprite.rotation += 0.04;
        const y = prop.baseY + Math.sin(time / 220 + prop.sprite.x) * 7;
        prop.sprite.y = y;
        (prop.sprite.body as Phaser.Physics.Arcade.Body).reset(prop.sprite.x, y);
        this.pullShell(prop);
      }
    }
  }

  private magnet(prop: Prop): void {
    if (prop.world !== 'both' && prop.world !== this.world) return;
    const dx = this.player.x - prop.sprite.x;
    const dy = this.player.y - 20 - prop.baseY;
    if (dx * dx + dy * dy > 76 * 76) return;
    prop.sprite.x += dx * 0.22;
    prop.baseY += dy * 0.22;
  }

  private pullShell(prop: Prop): void {
    if (prop.world !== this.world) return;
    const dx = this.player.x - prop.sprite.x;
    const dy = this.player.y - 24 - prop.baseY;
    if (dx * dx + dy * dy > 68 * 68) return;
    prop.sprite.x += dx * 0.18;
    prop.baseY += dy * 0.18;
  }

  private tickShield(dt: number): void {
    if (this.shieldLeft <= 0) return;
    const before = this.shieldLeft;
    this.shieldLeft = Math.max(0, this.shieldLeft - dt);
    if (before > SHIELD_WARN_MS && this.shieldLeft <= SHIELD_WARN_MS) this.shieldTick = 0;
    if (this.shieldLeft > 0 && this.shieldLeft <= SHIELD_WARN_MS) {
      this.shieldTick -= dt;
      if (this.shieldTick <= 0) {
        this.shieldTick = 170;
        audio.shellWarn();
      }
    }
    if (this.shieldLeft === 0) this.popShell();
  }

  private placeShellAura(): void {
    if (this.shieldLeft <= 0) {
      this.shellAura.setVisible(false);
      return;
    }
    const warn = this.shieldLeft <= SHIELD_WARN_MS;
    const flicker = warn ? 0.4 + 0.6 * Math.abs(Math.sin(this.time.now / 55)) : 0.92;
    this.shellAura.setVisible(true);
    this.shellAura.setTexture(this.world === 'night' ? 'shell-night' : 'shell-day');
    this.shellAura.setPosition(this.visual.x, this.visual.y - 26);
    this.shellAura.setRotation(this.time.now / 260);
    this.shellAura.setScale((warn ? 1.42 : 1.28) + (warn ? 0.1 * Math.sin(this.time.now / 70) : 0));
    this.shellAura.setAlpha(flicker);
  }

  private grantShell(x: number, y: number): void {
    this.shieldLeft = SHIELD_MS;
    this.shieldTick = 0;
    audio.shell();
    this.popup(x, y - 18, 'SHELL', '#fff1a8');
    this.dust.explode(14, x, y);
    this.flash(this.world === 'night' ? 0x9af6ff : 0xffe08a, 0.28);
  }

  private popShell(): void {
    this.shieldLeft = 0;
    this.shieldTick = 0;
    audio.shellPop();
    this.dust.explode(20, this.visual.x, this.visual.y - 26);
    this.flash(0xfff1a8, 0.34);
    this.shake(90, 0.005);
    this.popup(this.visual.x, this.visual.y - 46, 'POP', '#ffd0d0');
    this.shellAura.setVisible(false);
  }

  private onPlayerShell = (_player: unknown, shell: unknown): void => {
    this.takeShell(shell as Phaser.Physics.Arcade.Sprite, false);
  };

  private onEchoShell = (_echo: unknown, shell: unknown): void => {
    if (this.echoLife <= 0) return;
    this.takeShell(shell as Phaser.Physics.Arcade.Sprite, true);
  };

  private takeShell(shell: Phaser.Physics.Arcade.Sprite, byEcho: boolean): void {
    if (!this.alive || !shell.active || shell.getData('gone')) return;
    const world = shell.getData('world') as WorldId;
    const owner = byEcho ? this.echoWorld : this.world;
    if (world !== 'both' && world !== owner) return;
    this.vanish(shell);
    this.grantShell(shell.x, shell.y);
  }

  private pushTrail(): void {
    this.trailX[this.trailI] = this.visual.x - 18;
    this.trailY[this.trailI] = this.visual.y - 30;
    this.trailC[this.trailI] = this.world === 'day' ? 0xffe08a : 0x9af6ff;
    this.trailI = (this.trailI + 1) % 18;
    if (this.trailN < 18) this.trailN++;
  }

  private drawTrail(): void {
    this.ribbon.clear();
    for (let n = 0; n < this.trailN; n++) {
      const i = (this.trailI - 1 - n + 36) % 18;
      const t = 1 - n / 18;
      this.ribbon.fillStyle(this.trailC[i], 0.15 + t * 0.4);
      this.ribbon.fillCircle(this.trailX[i], this.trailY[i], 2 + t * 6);
    }
  }

  private canStand: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (obj, tile) => {
    const object = obj as Phaser.Types.Physics.Arcade.GameObjectWithBody;
    const ground = tile as Phaser.Types.Physics.Arcade.GameObjectWithBody;
    if (!object.body || !ground.body || !this.alive) return false;
    const world = ground.getData('world') as WorldId;
    const owner = object.getData('world') as WorldId;
    if (world !== 'both' && world !== owner) return false;
    const body = object.body as Phaser.Physics.Arcade.Body;
    const top = (ground.body as Phaser.Physics.Arcade.StaticBody).top;
    if (body.velocity.y < -30) return false;
    if (body.bottom > top + 42) return false;
    return true;
  };

  private onPlayerHazard = (_player: unknown, hazard: unknown): void => {
    if (!this.alive) return;
    const haz = hazard as Phaser.Physics.Arcade.Sprite;
    if (!haz.active || haz.getData('gone')) return;
    const world = haz.getData('world') as WorldId;
    if (world !== 'both' && world !== this.world) return;
    if (this.sliding && haz.getData('kind') === 'saw') return;
    if (this.slipLeft > 0) {
      this.breakHazard(haz, true, 'slip');
      return;
    }
    if (this.shieldLeft > 0) {
      this.breakHazard(haz, true, 'shell');
      return;
    }
    this.kill();
  };

  private onEchoHazard = (_echo: unknown, hazard: unknown): void => {
    if (this.echoLife <= 0 || !this.alive) return;
    const haz = hazard as Phaser.Physics.Arcade.Sprite;
    if (!haz.active || haz.getData('gone')) return;
    const world = haz.getData('world') as WorldId;
    if (world !== 'both' && world !== this.echoWorld) return;
    this.breakHazard(haz, false);
  };

  private onPlayerCoin = (_player: unknown, coin: unknown): void => {
    this.collect(coin as Phaser.Physics.Arcade.Sprite, false);
  };

  private onEchoCoin = (_echo: unknown, coin: unknown): void => {
    if (this.echoLife <= 0) return;
    this.collect(coin as Phaser.Physics.Arcade.Sprite, true);
  };

  private shouldLandHazard: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (hazard, floor) => {
    const haz = hazard as Phaser.Physics.Arcade.Sprite;
    const ground = floor as Phaser.Types.Physics.Arcade.GameObjectWithBody;
    if (haz.getData('kind') !== 'drop' || !haz.getData('falling')) return false;
    const world = ground.getData('world') as WorldId;
    const owner = haz.getData('world') as WorldId;
    return world === 'both' || owner === 'both' || world === owner;
  };

  private onHazardLand: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (hazard, floor) => {
    const haz = hazard as Phaser.Physics.Arcade.Sprite;
    const body = haz.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(0, 0);
    haz.setImmovable(true);
    haz.setData('falling', false);
    haz.setData('kind', 'mine');
    const ground = floor as Phaser.Types.Physics.Arcade.GameObjectWithBody;
    const top = (ground.body as Phaser.Physics.Arcade.StaticBody).top;
    haz.y = top - 18;
    body.reset(haz.x, haz.y);
    const prop = this.props.find((item) => item.sprite === haz);
    if (prop) {
      prop.kind = 'mine';
      prop.baseY = haz.y;
    }
  };

  private collect(coin: Phaser.Physics.Arcade.Sprite, byEcho: boolean): void {
    if (!this.alive || !coin.active || coin.getData('gone')) return;
    const world = coin.getData('world') as WorldId;
    const owner = byEcho ? this.echoWorld : this.world;
    if (world !== 'both' && world !== owner) return;
    this.vanish(coin);
    this.coinCount += 1;
    const mult = this.combo;
    this.raiseCombo();
    const pts = 100 * mult;
    this.coinPoints += pts;
    this.popup(coin.x, coin.y - 18, `+${pts}`, '#ffe08a');
    audio.coin(mult);
    this.dust.explode(8, coin.x, coin.y);
  }

  private breakHazard(haz: Phaser.Physics.Arcade.Sprite, byPlayer: boolean, style: 'slip' | 'echo' | 'shell' = 'echo'): void {
    if (!this.alive || !haz.active || haz.getData('gone')) return;
    this.vanish(haz);
    this.echoes += 1;
    const mult = this.combo;
    this.raiseCombo();
    const pts = 250 * mult;
    if (style === 'shell') this.shellPoints += pts;
    else this.echoPoints += pts;
    this.popup(haz.x, haz.y - 24, style === 'shell' ? `SMASH +${pts}` : `+${pts}`, style === 'shell' ? '#fff1a8' : '#c9fff6');
    if (style === 'shell') audio.shellSmash();
    else audio.echo();
    this.dust.explode(byPlayer ? 16 : 10, haz.x, haz.y);
    this.hitStop(byPlayer ? 50 : 32);
    this.shake(70, byPlayer ? 0.006 : 0.0035);
  }

  private raiseCombo(): void {
    this.combo = Math.min(MAX_COMBO, this.combo + 1);
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = 2400;
    this.tweens.killTweensOf(this.comboText);
    this.comboText.setScale(1.28);
    this.tweens.add({
      targets: this.comboText,
      scaleX: 1,
      scaleY: 1,
      duration: 160,
      ease: 'Back.easeOut',
    });
  }

  private vanish(sprite: Phaser.Physics.Arcade.Sprite): void {
    if (sprite.getData('gone')) return;
    sprite.setData('gone', true);
    sprite.setActive(false).setVisible(false);
    const body = sprite.body as Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody | null;
    if (body) body.enable = false;
    this.trash.push(sprite);
  }

  private flushTrash(): void {
    if (!this.trash.length) return;
    const doomed = new Set<Phaser.GameObjects.Sprite>(this.trash);
    for (const sprite of this.trash) sprite.destroy();
    this.trash.length = 0;
    this.props = this.props.filter((prop) => !doomed.has(prop.sprite));
  }

  private recycle(): void {
    const left = this.cameras.main.scrollX - 260;
    this.props = this.props.filter((prop) => {
      if (prop.sprite.getData('gone')) return true;
      if (prop.sprite.x < left) {
        prop.sprite.destroy();
        return false;
      }
      return true;
    });
    this.spawned = this.spawned.filter((chunk) => chunk.x > left - 800);
  }

  private spawnNext(): void {
    let chunk: Chunk;
    if (this.tutorial < TUTORIAL_IDS.length) {
      chunk = chunkById(TUTORIAL_IDS[this.tutorial]);
      this.tutorial += 1;
    } else if (this.lastChunk === 'shell' || this.lastChunk === '') {
      chunk = chunkById('relief');
      this.sinceRelief = 0;
    } else {
      const tier = tierFor(this.meters);
      chunk = pickChunk(tier, this.lastChunk, this.sinceRelief);
      this.sinceRelief = chunk.relief ? 0 : this.sinceRelief + 1;
    }
    this.lastChunk = chunk.id;
    this.stamp(chunk);
  }

  private stamp(chunk: Chunk): void {
    const scale = this.speed / chunkPace(this.meters);
    const origin = this.cursorX;
    const biome = BIOMES[this.biome].id;
    for (const seg of chunk.floors) {
      const x0 = origin + seg.x * CELL * scale;
      const x1 = origin + (seg.x + seg.w) * CELL * scale;
      const y = GROUND_Y - seg.lift;
      const lifted = seg.lift > 0;
      let n = 0;
      for (let x = x0; x < x1 - 0.5; x += 48) {
        const w = Math.min(48, x1 - x);
        const key = `${lifted ? 'plat' : 'ground'}-${biome}-${seg.world}-${n % 3}`;
        const tile = this.floors.create(x, y, key) as Phaser.Physics.Arcade.Sprite;
        tile.setOrigin(0, 0);
        tile.setPosition(x, y);
        if (w < 47) tile.setDisplaySize(w, lifted ? 42 : 96);
        tile.refreshBody();
        tile.setDepth(6);
        tile.setData('world', seg.world);
        this.props.push({ sprite: tile, world: seg.world, kind: 'floor', baseY: y });
        if (!lifted && Math.random() < 0.28) {
          const flower = this.add.sprite(x + 10 + Math.random() * Math.max(8, w - 16), y, 'flower', Math.floor(Math.random() * 3));
          flower.setOrigin(0.5, 1).setDepth(6.2);
          this.props.push({ sprite: flower, world: seg.world, kind: 'deco', baseY: y });
        }
        n += 1;
      }
    }
    for (const piece of chunk.pieces) {
      this.spawnPiece(piece, origin + piece.x * CELL * scale);
    }
    this.spawned.push({ x: origin, hint: chunk.hint, shown: false });
    this.cursorX = origin + chunk.w * CELL * scale;
  }

  private spawnPiece(piece: Piece, x: number): void {
    if (piece.kind === 'shield') {
      const y = GROUND_Y - piece.lift;
      const key = piece.world === 'night' ? 'shell-night' : 'shell-day';
      const shell = this.shells.create(x, y, key) as Phaser.Physics.Arcade.Sprite;
      shell.setImmovable(true);
      const body = shell.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setCircle(16, 8, 8);
      shell.setDepth(7);
      shell.setData('world', piece.world);
      shell.setData('kind', 'shield');
      this.props.push({ sprite: shell, world: piece.world, kind: 'shield', baseY: y });
      return;
    }

    if (piece.kind === 'coin') {
      const y = GROUND_Y - piece.lift;
      const key = piece.world === 'night' ? 'coin-night' : 'coin-day';
      const coin = this.coinGroup.create(x, y, key, 0) as Phaser.Physics.Arcade.Sprite;
      coin.setImmovable(true);
      (coin.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      coin.setDepth(7);
      coin.setData('world', piece.world);
      coin.setData('kind', 'coin');
      this.props.push({ sprite: coin, world: piece.world, kind: 'coin', baseY: y });
      return;
    }

    const y = piece.kind === 'laser' ? GROUND_Y - 170 : GROUND_Y - piece.lift;
    const key = piece.kind === 'laser' ? 'laser' : piece.kind === 'saw' ? 'saw' : `mine-${piece.world}`;
    const haz = this.hazards.create(x, y, key) as Phaser.Physics.Arcade.Sprite;
    haz.setImmovable(true);
    const body = haz.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    if (piece.kind === 'laser') {
      body.setSize(22, 340);
      body.setOffset(13, 0);
      haz.setTint(worldTint(piece.world));
    } else if (piece.kind === 'saw') {
      body.setCircle(16, 6, 6);
      haz.setTint(worldTint(piece.world));
    } else {
      body.setCircle(15, 5, 5);
    }
    haz.setDepth(8);
    haz.setData('world', piece.world);
    haz.setData('kind', piece.kind);
    haz.setData('falling', false);
    this.props.push({ sprite: haz, world: piece.world, kind: piece.kind, baseY: y });
  }

  private totalScore(): number {
    return Math.floor(this.meters) * 10 + this.coinPoints + this.echoPoints + this.shellPoints;
  }

  private kill(): void {
    if (!this.alive || this.ended) return;
    this.alive = false;
    (this.player.body as Phaser.Physics.Arcade.Body).enable = false;
    this.dismissEcho();
    audio.death();
    audio.duck();
    this.hitStop(110);
    this.shake(340, 0.02);
    this.dust.explode(26, this.visual.x, this.visual.y - 20);
    this.tweens.add({
      targets: this.visual,
      alpha: 0,
      scaleX: 1.7,
      scaleY: 1.7,
      duration: 320,
      ease: 'Quad.easeOut',
    });
    this.glow.setVisible(false);
    this.shellAura.setVisible(false);
    const result = this.makeResult();
    this.time.delayedCall(920, () => {
      if (this.physics.world?.isPaused) this.physics.world.resume();
      this.tweens.timeScale = 1;
      this.anims.globalTimeScale = 1;
      this.ended = true;
      this.scene.start('GameOver', result);
    });
  }

  private makeResult(): RunResult {
    const score = this.totalScore();
    const saved = commitRun({
      score,
      meters: Math.floor(this.meters),
      coins: this.coinCount,
      echoes: this.echoes,
    });
    return {
      score,
      meters: Math.floor(this.meters),
      coins: this.coinCount,
      echoes: this.echoes,
      maxCombo: this.maxCombo,
      distPoints: Math.floor(this.meters) * 10,
      coinPoints: this.coinPoints,
      echoPoints: this.echoPoints,
      shellPoints: this.shellPoints,
      rank: saved.rank,
      isNewBest: saved.isNewBest,
      runId: saved.runId,
    };
  }

  private buildHud(): void {
    this.hud = this.add.container(0, 0).setDepth(30);
    this.scoreText = this.add.text(24, 16, '0', textStyle(30, '#fff8ee', true));
    this.metaText = this.add.text(24, 56, '', textStyle(14, '#e7fff6'));
    this.bestText = this.add.text(VIEW_W - 24, 18, '', textStyle(15, '#ffe08a', true)).setOrigin(1, 0);
    this.comboText = this.add.text(VIEW_W / 2, 22, '', textStyle(22, '#fff8ee', true)).setOrigin(0.5, 0);
    this.banner = this.add.text(VIEW_W / 2, 108, '', textStyle(20, '#fff8ee', true)).setOrigin(0.5).setAlpha(0);
    this.hint = this.add.text(VIEW_W / 2, 168, '', textStyle(16, '#fff8ee', true)).setOrigin(0.5).setAlpha(0);
    this.worldText = this.add.text(24, 80, 'DAY', textStyle(16, '#ffe08a', true));
    this.muteText = this.add.text(VIEW_W - 24, 44, '', textStyle(13, '#ffe08a')).setOrigin(1, 0);
    this.cdGfx = this.add.graphics();
    this.flashRect = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0xffffff, 1).setOrigin(0).setAlpha(0);
    this.hud.add([
      this.scoreText,
      this.metaText,
      this.bestText,
      this.comboText,
      this.banner,
      this.hint,
      this.worldText,
      this.muteText,
      this.cdGfx,
      this.flashRect,
    ]);

    this.pauseRoot = this.add.container(0, 0).setVisible(false);
    const dim = this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x071018, 0.8);
    const title = this.add.text(VIEW_W / 2, 118, 'PAUSED', textStyle(42, '#fff8ee', true)).setOrigin(0.5);
    const resume = this.menuButton(VIEW_W / 2, 214, 'RESUME', () => this.setPaused(false));
    const retry = this.menuButton(VIEW_W / 2, 274, 'RETRY', () => this.leave('Game'));
    const toTitle = this.menuButton(VIEW_W / 2, 334, 'TITLE', () => this.leave('Title'));
    const note = this.add.text(VIEW_W / 2, 396, 'ESC resumes    M mutes', textStyle(14, '#d5fff2')).setOrigin(0.5);
    this.pauseRoot.add([dim, title, resume, retry, toTitle, note]);
    this.hud.add(this.pauseRoot);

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
    void phaseBtn;
    void slideBtn;
    void jumpBtn;

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.wasTouch) this.touchRoot.setVisible(true);
    });
  }

  private menuButton(x: number, y: number, label: string, onClick: () => void): Phaser.GameObjects.Text {
    const text = this.add.text(x, y, label, textStyle(24, '#fff8ee', true)).setOrigin(0.5);
    text.setInteractive({ useHandCursor: true });
    text.on('pointerover', () => text.setScale(1.06));
    text.on('pointerout', () => text.setScale(1));
    text.on('pointerdown', () => {
      if (!this.paused) return;
      onClick();
    });
    text.disableInteractive();
    return text;
  }

  private touchButton(x: number, y: number, w: number, h: number, label: string): Phaser.GameObjects.Rectangle {
    const rect = this.add.rectangle(x, y, w, h, 0x071018, 0.4).setOrigin(0).setStrokeStyle(2, 0xffffff, 0.45);
    rect.setInteractive();
    const text = this.add.text(x + w / 2, y + h / 2, label, textStyle(16, '#fff8ee', true)).setOrigin(0.5);
    this.touchRoot.add([rect, text]);
    return rect;
  }

  private updateHud(dt: number): void {
    const total = this.totalScore();
    this.scoreText.setText(formatNum(total));
    this.metaText.setText(`${Math.floor(this.meters)}m     ${this.coinCount} coins     ${this.echoes} echoes`);
    this.bestText.setText(`BEST  ${formatNum(this.surpassed ? total : this.best)}`);
    this.bestText.setColor(this.surpassed ? '#fff1a8' : '#ffe08a');
    const name = comboName(this.combo);
    this.comboText.setText(name ? `x${this.combo}  ${name}` : this.combo > 1 ? `x${this.combo}` : '');
    this.comboText.setColor(this.combo >= 4 ? '#ffe08a' : '#fff8ee');
    const night = this.world === 'night';
    const ready = this.phaseCd <= 0;
    const pulse = ready ? 0.65 + Math.sin(this.time.now / 140) * 0.35 : 1;
    this.worldText.setText(night ? 'NIGHT' : 'DAY');
    this.worldText.setColor(night ? '#9af6ff' : '#ffe08a');
    this.worldText.setAlpha(pulse);
    this.muteText.setText(audio.isMuted ? 'MUTED' : '');

    const t = ready ? 1 : 1 - this.phaseCd / PHASE_CD_MS;
    this.cdGfx.clear();
    this.cdGfx.fillStyle(0x071018, 0.45);
    this.cdGfx.fillRoundedRect(90, 86, 140, 10, 5);
    this.cdGfx.fillStyle(night ? 0x7ef0ff : 0xffd56a, 1);
    this.cdGfx.fillRoundedRect(90, 86, Math.max(6, 140 * t), 10, 5);
    if (this.shieldLeft > 0) {
      const left = this.shieldLeft / SHIELD_MS;
      const warn = this.shieldLeft <= SHIELD_WARN_MS;
      this.cdGfx.fillStyle(0x071018, 0.45);
      this.cdGfx.fillRoundedRect(24, 108, 150, 8, 4);
      this.cdGfx.fillStyle(warn ? 0xff6b6b : 0xfff1a8, 1);
      this.cdGfx.fillRoundedRect(24, 108, Math.max(4, 150 * left), 8, 4);
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      this.banner.setAlpha(Math.min(1, this.bannerTimer / 300));
    }
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      this.hint.setAlpha(Math.min(1, this.hintTimer / 280));
    } else if (!this.onboarded && this.runTime < 8000) {
      this.hint.setText(openingHint(this.lastInput?.device ?? 'keyboard'));
      this.hint.setAlpha(0.9);
    } else if (this.hint.alpha > 0 && this.runTime >= 8000 && this.hintTimer <= 0) {
      this.hint.setAlpha(0);
    }
  }

  private showBanner(msg: string): void {
    this.banner.setText(msg);
    this.banner.setAlpha(1);
    this.bannerTimer = 1600;
  }

  private showHint(msg: string): void {
    this.hint.setText(adaptHint(msg, this.lastInput?.device ?? 'keyboard'));
    this.hint.setAlpha(1);
    this.hintTimer = 3400;
  }

  private setPaused(paused: boolean): void {
    if (!this.alive || this.ended) return;
    this.paused = paused;
    this.pauseRoot.setVisible(paused);
    this.hint.setVisible(!paused);
    this.banner.setVisible(!paused);
    this.pauseRoot.each((child: Phaser.GameObjects.GameObject) => {
      const text = child as Phaser.GameObjects.Text;
      if (typeof text.setInteractive === 'function' && text !== this.pauseRoot.getAt(0) && typeof text.text === 'string' && text.text !== 'PAUSED' && !text.text.startsWith('ESC')) {
        if (paused) text.setInteractive({ useHandCursor: true });
        else text.disableInteractive();
      }
    });
    audio.ui();
  }

  private leave(target: 'Game' | 'Title'): void {
    if (this.physics.world?.isPaused) this.physics.world.resume();
    this.tweens.timeScale = 1;
    this.anims.globalTimeScale = 1;
    this.ended = true;
    if (target === 'Title') audio.setMood('title');
    this.scene.start(target);
  }

  private pinHud = (): void => {
    this.hud.setPosition(this.cameras.main.scrollX, this.cameras.main.scrollY);
    this.speedLines.setPosition(this.cameras.main.scrollX, this.cameras.main.scrollY);
  };

  private popup(x: number, y: number, msg: string, color: string): void {
    const text = this.add.text(x, y, msg, textStyle(16, color, true)).setOrigin(0.5).setDepth(18);
    this.tweens.add({
      targets: text,
      y: y - 36,
      alpha: 0,
      duration: 640,
      onComplete: () => text.destroy(),
    });
  }

  private flash(color: number, alpha: number): void {
    this.flashRect.setFillStyle(color, 1);
    this.flashRect.setAlpha(REDUCE_MOTION ? Math.min(alpha, 0.08) : alpha);
    this.tweens.killTweensOf(this.flashRect);
    this.tweens.add({ targets: this.flashRect, alpha: 0, duration: 220 });
  }

  private shake(ms: number, intensity: number): void {
    this.cameras.main.shake(ms, REDUCE_MOTION ? intensity * 0.2 : intensity);
  }

  private hitStop(ms: number): void {
    this.hitUntil = performance.now() + (REDUCE_MOTION ? Math.min(40, ms) : ms);
  }

  private chromatic(): void {
    const frame = this.visual.frame.name;
    const ghost = (dx: number, tint: number) => {
      const img = this.add
        .image(this.visual.x + dx, this.visual.y, 'runner', frame)
        .setOrigin(0.5, 1)
        .setTint(tint)
        .setAlpha(0.7)
        .setDepth(12);
      this.tweens.add({
        targets: img,
        x: img.x + dx * 1.4,
        alpha: 0,
        duration: 170,
        onComplete: () => img.destroy(),
      });
    };
    ghost(-12, 0xff4466);
    ghost(12, 0x66eeff);
  }
}
