import { BIOMES } from './art';
import { GROUND_Y, VIEW_H, VIEW_W } from './config';

interface Band {
  day: Phaser.GameObjects.TileSprite;
  night: Phaser.GameObjects.TileSprite;
  factor: number;
}

export class Backdrop {
  private daySky: Phaser.GameObjects.Image;
  private nightSky: Phaser.GameObjects.Image;
  private dayAbyss: Phaser.GameObjects.Image;
  private nightAbyss: Phaser.GameObjects.Image;
  private bands: Band[] = [];
  private biome = 0;

  constructor(scene: Phaser.Scene) {
    const sky = (key: string, depth: number) =>
      scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(depth).setScrollFactor(0);
    this.daySky = sky('sky-hills-day', 0);
    this.nightSky = sky('sky-hills-night', 0);
    this.dayAbyss = scene.add
      .image(0, GROUND_Y, 'abyss-hills-day')
      .setOrigin(0, 0)
      .setDisplaySize(VIEW_W, VIEW_H - GROUND_Y)
      .setDepth(1)
      .setScrollFactor(0);
    this.nightAbyss = scene.add
      .image(0, GROUND_Y, 'abyss-hills-night')
      .setOrigin(0, 0)
      .setDisplaySize(VIEW_W, VIEW_H - GROUND_Y)
      .setDepth(1)
      .setScrollFactor(0);

    const specs: { name: string; factor: number; depth: number }[] = [
      { name: 'hills', factor: 0.12, depth: 2 },
      { name: 'clouds', factor: 0.2, depth: 3 },
      { name: 'trees', factor: 0.38, depth: 4 },
      { name: 'bush', factor: 0.58, depth: 5 },
    ];
    for (const spec of specs) {
      const day = scene.add
        .tileSprite(0, 0, VIEW_W, VIEW_H, `${spec.name}-hills-day`)
        .setOrigin(0, 0)
        .setDepth(spec.depth)
        .setScrollFactor(0);
      const night = scene.add
        .tileSprite(0, 0, VIEW_W, VIEW_H, `${spec.name}-hills-night`)
        .setOrigin(0, 0)
        .setDepth(spec.depth)
        .setScrollFactor(0);
      this.bands.push({ day, night, factor: spec.factor });
    }
    this.setMix(0);
  }

  setBiome(index: number): void {
    this.biome = index;
    const id = BIOMES[index].id;
    this.daySky.setTexture(`sky-${id}-day`);
    this.nightSky.setTexture(`sky-${id}-night`);
    this.dayAbyss.setTexture(`abyss-${id}-day`);
    this.nightAbyss.setTexture(`abyss-${id}-night`);
    const names = ['hills', 'clouds', 'trees', 'bush'];
    this.bands.forEach((band, i) => {
      band.day.setTexture(`${names[i]}-${id}-day`);
      band.night.setTexture(`${names[i]}-${id}-night`);
    });
  }

  setMix(mix: number): void {
    const day = 1 - mix;
    this.paint(this.daySky, day);
    this.paint(this.nightSky, mix);
    this.paint(this.dayAbyss, day);
    this.paint(this.nightAbyss, mix);
    for (const band of this.bands) {
      this.paint(band.day, day);
      this.paint(band.night, mix);
    }
  }

  private paint(image: Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite, alpha: number): void {
    const visible = alpha > 0.02;
    image.setVisible(visible);
    if (visible) image.setAlpha(alpha);
  }

  scroll(x: number): void {
    for (const band of this.bands) {
      band.day.tilePositionX = x * band.factor;
      band.night.tilePositionX = x * band.factor;
    }
  }

  get index(): number {
    return this.biome;
  }
}
