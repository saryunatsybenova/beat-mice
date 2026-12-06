import Phaser from 'phaser';
import type { GameStage } from './GameState';
import type { MouseField } from './MouseField';
import { GARDEN_VISITORS as SETTINGS } from './settings';
import { COLORS, getTheme } from './theme';

type VisitorType = typeof SETTINGS.typesByStage[3][number] | typeof SETTINGS.winterTypes[number];
type FieldBounds = MouseField['gardenBounds'];
type Route = { y: number; scale: number };
type Extent = { side: number; above: number; below: number };
type VisitorArt = {
  object: Phaser.GameObjects.Container;
  animate: (elapsed: number, progress: number) => void;
};

/** Декоративный слой над травой и краями нор, под игровыми целями. */
export class GardenVisitors {
  // Собственный генератор сохраняет последовательность бросков мышей и предметов.
  private readonly random = new Phaser.Math.RandomDataGenerator([String(performance.now())]);
  private dueAt?: number;
  private active?: VisitorArt & { type: VisitorType; direction: number; elapsed: number; route?: Route };
  private bounds!: FieldBounds;

  constructor(private readonly scene: Phaser.Scene, private readonly field: MouseField) {}

  startCounting(appearances: number): void {
    this.dueAt = appearances + SETTINGS.firstWaitAppearances;
  }

  resize(bounds: FieldBounds): void {
    this.bounds = bounds;
    if (this.active) this.active.route = this.findRoute(this.active.type, this.active.direction);
    this.position();
  }

  update(stage: GameStage, appearances: number, delta: number, canEnter = true): void {
    const active = this.active;
    if (!active) {
      if (getTheme() === 'sea') return;
      // Проверяем готовность в игровом кадре, чтобы переход фазы мог её отложить.
      const summerTypes = SETTINGS.typesByStage[stage === 1 || stage === 2 ? stage : 3];
      const types = summerTypes.length && getTheme() === 'winter' ? SETTINGS.winterTypes : summerTypes;
      if (canEnter && types.length && this.dueAt !== undefined && appearances >= this.dueAt) {
        if (!this.enter(types[this.random.between(0, types.length - 1)])) this.scheduleNext(appearances);
      }
      return;
    }
    if (!active.route) {
      this.scheduleNext(appearances);
      return;
    }
    if (!active.object.visible) {
      active.object.setVisible(true);
      return;
    }
    active.elapsed += delta;
    if (active.elapsed >= SETTINGS[active.type].durationMs) {
      this.scheduleNext(appearances);
    } else {
      this.position();
    }
  }

  hide(): void {
    this.active?.object.setVisible(false);
  }

  clear(): void {
    this.dueAt = undefined;
    this.active?.object.destroy();
    this.active = undefined;
  }

  private scheduleNext(appearances: number): void {
    this.clear();
    const { min, max } = SETTINGS.nextWaitAppearances;
    this.dueAt = appearances + this.random.between(min, max);
  }

  private enter(type: VisitorType): boolean {
    const direction = this.random.between(0, 1) === 0 ? -1 : 1;
    const route = this.findRoute(type, direction);
    if (!route) return false;
    const art = VISITOR_ART[type](this.scene);
    const { object } = art;
    object.setDepth(-4).setName(type);
    this.active = { ...art, type, direction, elapsed: 0, route };
    this.dueAt = undefined;
    this.position();
    return true;
  }

  private findRoute(type: VisitorType, direction: number): Route | undefined {
    const { holes, holeVerticalExtent } = this.field;
    const extent = SETTINGS[type].extent;
    const rows = [...new Set(holes.map(hole => hole.y))].sort((a, b) => a - b);
    const lanes = rows.slice(1).map((next, index) => {
      const top = rows[index] + holeVerticalExtent.below + SETTINGS.routePadding;
      const bottom = next - holeVerticalExtent.above - SETTINGS.routePadding;
      return { top, bottom, maxScale: (bottom - top) / (extent.above + extent.below) };
    });
    if (direction < 0) lanes.reverse();
    const lane = lanes.find(({ maxScale }) => maxScale >= 1)
      ?? lanes.find(({ maxScale }) => maxScale >= SETTINGS.minRouteScale);
    if (!lane) return;
    const scale = Math.min(1, lane.maxScale);
    return { y: (lane.top + lane.bottom + (extent.above - extent.below) * scale) / 2, scale };
  }

  private position(): void {
    const active = this.active;
    if (!active) return;
    const { object, type, direction, elapsed, route } = active;
    if (!route) {
      object.setVisible(false);
      return;
    }
    const { x, width } = this.bounds;
    const progress = elapsed / SETTINGS[type].durationMs;
    const travel = direction > 0 ? progress : 1 - progress;
    const { y: centerY, scale } = route;
    const { entryMargin } = SETTINGS;
    const centerX = x - entryMargin + travel * (width + 2 * entryMargin);
    const extent = SETTINGS[type].extent;
    const alpha = Math.min(this.edgeAlpha(centerX, centerY, extent, scale), this.targetAlpha(centerX, centerY, extent, scale));
    object.setPosition(centerX, centerY).setScale(direction * scale, scale)
      .setAlpha(alpha);
    active.animate(elapsed, progress);
  }

  private edgeAlpha(centerX: number, centerY: number, { side, above, below }: Extent, scale: number): number {
    const { x, y, width, height, radius } = this.bounds;
    const crossMargin = Math.min(centerY - y - above * scale, y + height - centerY - below * scale);
    // У закруглённого края учитываем ближайший к нему угол габаритов фигуры.
    const corner = Math.max(0, radius - crossMargin);
    const inset = radius - Math.sqrt(Math.max(0, radius ** 2 - corner ** 2));
    const distance = Math.min(centerX - x, x + width - centerX) - side * scale;
    return Phaser.Math.Clamp((distance - inset) / SETTINGS.edgeFadeDistance, 0, 1);
  }

  private targetAlpha(x: number, y: number, extent: Extent, scale: number): number {
    let gap: number = SETTINGS.targetFadeDistance;
    const check = (target: Phaser.GameObjects.Container | null | undefined, area: Extent) => {
      if (!target?.visible || target.alpha === 0) return;
      const dx = Math.abs(x - target.x) - extent.side * scale - area.side * Math.abs(target.scaleX);
      const dy = Math.max(target.y - area.above * target.scaleY - (y + extent.below * scale),
        y - extent.above * scale - (target.y + area.below * target.scaleY));
      gap = Math.min(gap, Math.max(dx, dy));
    };
    const areas = SETTINGS.targetExtents;
    for (const hole of this.field.holes) {
      check(hole.mouse, areas.mouse);
      check(hole.item, areas.item);
      check(hole.cover, areas.cover);
      for (const fading of hole.fadingObjects) check(fading, areas.fading);
    }
    check(this.field.predictionMarker, areas.prediction);
    return Phaser.Math.Clamp(gap / SETTINGS.targetFadeDistance, 0, 1);
  }
}

function makeRollingVisitor(scene: Phaser.Scene, paint: (g: Phaser.GameObjects.Graphics) => void): VisitorArt {
  const art = scene.add.graphics();
  paint(art);
  const shadow = scene.add.ellipse(0, 22, 38, 8, 0x517e99, 0.24);
  const object = scene.add.container(0, 0, [shadow, art]);
  return { object, animate: (_, progress) => { art.setRotation(progress * SETTINGS.rolling.turns * Math.PI * 2); } };
}

const VISITOR_ART: Record<VisitorType, (scene: Phaser.Scene) => VisitorArt> = {
  butterfly: makeButterfly, hedgehog: makeHedgehog, cat: makeCat, koala: makeKoala,
  mandarin: scene => makeRollingVisitor(scene, g => {
    g.fillStyle(0xad4f1d).fillEllipse(0, 2, 38, 36)
      .fillStyle(0xf58729).fillEllipse(0, 0, 35, 34)
      .fillStyle(0xffb747).fillEllipse(-6, -7, 18, 12)
      .lineStyle(2, 0x85552f).lineBetween(0, -13, -2, -22)
      .fillStyle(0x356345).fillEllipse(7, -19, 17, 8)
      .fillStyle(0x779c50).fillEllipse(7, -20, 13, 4)
      .fillStyle(0xe56f21).fillCircle(8, 9, 1.4).fillCircle(11, 5, 1.1).fillCircle(3, 10, 1);
  }),
  shawarma: scene => makeRollingVisitor(scene, g => {
    g.fillStyle(0x996439).fillRoundedRect(-13, -21, 26, 43, 8)
      .fillStyle(0xf4d8a2).fillRoundedRect(-11, -18, 22, 38, 7)
      .fillStyle(0x644331).fillEllipse(0, -16, 23, 12)
      .fillStyle(0x78a64f).fillCircle(-7, -17, 4).fillCircle(4, -19, 4).fillCircle(8, -15, 3)
      .fillStyle(0xc25439).fillCircle(-2, -14, 3.5)
      .fillStyle(0xb77b4e).fillCircle(4, -15, 2.5)
      .lineStyle(2, 0xbf8959).lineBetween(-10, -5, 10, 8).lineBetween(-8, 10, -4, 12).lineBetween(4, 2, 7, 4);
  }),
  dumpling: scene => makeRollingVisitor(scene, g => {
    g.fillStyle(0x9d7958).fillEllipse(0, 3, 46, 28).fillEllipse(0, -4, 31, 26)
      .fillStyle(0xf3d4a0).fillEllipse(0, 2, 43, 25).fillEllipse(0, -5, 29, 23)
      .fillStyle(0xffebc3).fillEllipse(-2, 2, 35, 17)
      .lineStyle(2, 0xb58a60);
    for (let i = -3; i <= 3; i++) {
      const x = i * 5, y = -14 + i ** 2 * 1.5;
      g.lineBetween(x, y, x + 1, y + 4);
    }
  }),
};

function makeButterfly(scene: Phaser.Scene): VisitorArt {
  const object = scene.add.container();
  const wings = [1, -1].map(direction => {
    const side = scene.add.container().setScale(1, direction);
    side.add([
      scene.add.ellipse(9, -9, 13, 17, 0xbf80a9).setRotation(0.4),
      scene.add.ellipse(-1, -8, 12, 13, 0xd69abb).setRotation(-0.5),
      scene.add.ellipse(10, -11, 6, 8, 0xffd7a4).setRotation(0.4),
      scene.add.circle(-2, -8, 2, 0xffe4b9),
    ]);
    return side;
  });
  const antennae = scene.add.graphics().lineStyle(1.4, 0x695061)
    .lineBetween(6, 0, 12, -4).lineBetween(6, 0, 12, 4);
  object.add([...wings, scene.add.ellipse(0, 0, 17, 4, 0x695061), antennae]);
  return { object, animate: elapsed => {
    const flap = 0.27 + 0.73 * Math.abs(Math.cos(elapsed / SETTINGS.butterfly.flapMs * Math.PI));
    wings[0].setScale(1, flap);
    wings[1].setScale(1, -flap);
  } };
}

function makeHedgehog(scene: Phaser.Scene): VisitorArt {
  const object = scene.add.container();
  const body = scene.add.container();
  const spines = scene.add.graphics().fillStyle(0x775748);
  spines.fillEllipse(-4, -8, 44, 28);
  for (let index = 0; index < 5; index++) {
    const x = -24 + index * 7;
    const y = -15 - Math.sin(index * Math.PI / 5) * 7;
    spines.fillTriangle(x, y + 8, x - 5, y - 5, x + 10, y + 4);
  }
  const paws = [-14, 8].map(x => scene.add.ellipse(x, 4, 12, 6, 0x8c6752));
  body.add([
    ...paws, spines,
    scene.add.ellipse(11, -6, 26, 19, 0xe2bb91).setRotation(0.25),
    scene.add.circle(8, -13, 5, 0xc99176),
    scene.add.circle(16, -8, 2.2, COLORS.ink),
    scene.add.circle(25, -4, 3.3, COLORS.ink),
  ]);
  object.add([scene.add.ellipse(0, 7, 51, 10, COLORS.holeInner, 0.15), body]);
  return { object, animate: elapsed => {
    const step = Math.sin(elapsed * 2 * Math.PI / SETTINGS.hedgehog.stepMs);
    paws[0].x = -14 + 4 * step;
    paws[1].x = 8 - 4 * step;
    body.y = -Math.abs(step) * 2.5;
  } };
}

function makeCat(scene: Phaser.Scene): VisitorArt {
  const object = scene.add.container();
  const fur = 0xc88b58, stripe = 0x9b6245;
  const body = scene.add.container();
  const tail = scene.add.container(-21, -10, [
    scene.add.ellipse(-12, -6, 31, 8, fur).setRotation(0.55),
    scene.add.ellipse(-25, -13, 9, 7, stripe).setRotation(0.55),
  ]);
  const paws = [-15, -7, 12, 20].map((x, index) =>
    scene.add.ellipse(x, 1, 8, 15, index % 2 === 0 ? stripe : fur));
  const head = scene.add.container(23, -16, [
    scene.add.triangle(-9, -9, 0, 13, 3, 0, 12, 13, fur),
    scene.add.triangle(6, -8, 0, 13, 8, 0, 12, 13, fur),
    scene.add.ellipse(0, 0, 26, 21, fur),
    scene.add.ellipse(7, 4, 13, 9, COLORS.cream),
    scene.add.circle(5, -3, 2.1, COLORS.ink),
    scene.add.circle(13, 1, 2.3, stripe),
    scene.add.graphics().lineStyle(1.2, stripe).lineBetween(8, 4, 16, 6).lineBetween(8, 6, 15, 9),
  ]);
  const markings = scene.add.graphics().lineStyle(2.5, stripe)
    .lineBetween(-13, -19, -10, -12).lineBetween(-7, -20, -4, -14).lineBetween(0, -20, 3, -14);
  body.add([tail, ...paws, scene.add.ellipse(0, -8, 55, 26, fur), markings, head]);
  object.add([scene.add.ellipse(0, 8, 69, 11, COLORS.holeInner, 0.17), body]);
  return { object, animate: (elapsed, progress) => {
    const step = Math.sin(elapsed * 2 * Math.PI / SETTINGS.cat.stepMs);
    paws.forEach((paw, index) => { paw.rotation = step * (index % 2 === 0 ? 0.35 : -0.35); });
    body.y = -Math.abs(step);
    tail.rotation = Math.sin(elapsed * 2 * Math.PI / (SETTINGS.cat.stepMs * 3)) * 0.19;
    let glance = 0;
    for (const at of SETTINGS.cat.glanceAt) {
      const turn = (progress - at) / SETTINGS.cat.glanceDuration;
      if (turn > 0 && turn < 1) glance = Math.sin(turn * Math.PI);
    }
    head.setRotation(-0.46 * glance).setScale(1 - 0.15 * glance, 1);
  } };
}

function makeKoala(scene: Phaser.Scene): VisitorArt {
  const object = scene.add.container();
  const body = scene.add.container();
  const fur = 0x92969d, darkFur = 0x6e747b, earFur = 0xd4c5c6;
  const paws = [-12, 12].map(x => scene.add.ellipse(x, 6, 12, 9, darkFur));
  const ears = [-1, 1].flatMap(side => {
    const x = side * 19 + 3;
    return [
      scene.add.circle(x, -22, 12, fur).setStrokeStyle(1.5, darkFur),
      scene.add.circle(x + side * 8, -27, 4, fur),
      scene.add.circle(x + side * 9, -19, 3.5, fur),
      scene.add.circle(x, -22, 7.5, earFur),
    ];
  });
  body.add([
    ...paws,
    scene.add.ellipse(-4, 0, 37, 22, fur),
    scene.add.ellipse(6, 4, 18, 12, 0xd3cfc5),
    ...ears,
    scene.add.ellipse(3, -17, 36, 30, fur).setStrokeStyle(1.5, darkFur),
    scene.add.ellipse(5, -12, 24, 16, 0xd3cfc5),
    scene.add.circle(-5, -19, 2.4, COLORS.ink),
    scene.add.circle(14, -19, 2.4, COLORS.ink),
    scene.add.ellipse(6, -15, 9, 14, 0x3e3a40),
    scene.add.ellipse(4.5, -18, 2.4, 3.5, 0x82818b),
  ]);
  object.add([scene.add.ellipse(0, 8, 50, 10, COLORS.holeInner, 0.16), body]);
  return { object, animate: elapsed => {
    const step = Math.sin(elapsed * 2 * Math.PI / SETTINGS.koala.stepMs);
    paws[0].x = -12 + 4 * step;
    paws[1].x = 12 - 4 * step;
    body.y = -2 * Math.abs(step);
  } };
}
