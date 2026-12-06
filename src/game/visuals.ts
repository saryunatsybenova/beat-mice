import Phaser from 'phaser';
import { COLORS, getTheme } from './theme';
import type { MouseLook } from './personalTasks';

export type MouseType = 'normal' | 'decoy' | 'friendly' | 'golden' | 'helmet';
export type UsefulItemType = 'cheese' | 'bigCheese' | 'heart' | 'shield' | 'glasses' | 'clover' | 'coin' | 'flower';

export interface MouseAppearance {
  object: Phaser.GameObjects.Container;
  helmet?: Phaser.GameObjects.Container;
}

type PatternLook = Exclude<MouseLook, 'standard' | 'meme67' | 'verity'>;

const LOOK_COLORS = {
  spotted: { fur: 0xf3e9d8, ear: 0x40363b, innerEar: 0x8e7680, outline: 0x62545b, muzzle: 0xfff8ec },
  freckles: { fur: 0xe7b476, ear: 0xc98d55, innerEar: 0xf2c79a, outline: 0x9d673d, muzzle: 0xffe6ba },
  rosy: { fur: 0xdcd2fa, ear: 0x6246aa, innerEar: 0x9878d7, outline: 0x614a9b, muzzle: 0xeee6ff },
  striped: { fur: 0xf4eee2, ear: 0xe4dbd4, innerEar: 0xc3acb0, outline: 0x655d64, muzzle: 0xfffaf0 },
  fluffy: { fur: 0x76b8df, ear: 0x4c9ac5, innerEar: 0xbbdef5, outline: 0x407da5, muzzle: 0xeaf7ff },
  starry: { fur: 0x263e70, ear: 0x263961, innerEar: 0x3e5588, outline: 0x253052, muzzle: 0xb7c9ed },
  split: { fur: 0xf2e5cc, ear: 0xf2e5cc, innerEar: 0xd7b7ac, outline: 0x726783, muzzle: 0xfff1de },
} as const satisfies Record<PatternLook, { fur: number; ear: number; innerEar: number; outline: number; muzzle: number }>;
const SPLIT_FUR = 0x968aa8;
const GRADIENT_TOP = 0x58369d;
const COSMETIC_STAR = 0xffedb5;

const VERITY_SMILE = new Phaser.Curves.Path(-30, -4)
  .quadraticBezierTo(30, -4, 0, 7)
  .quadraticBezierTo(-30, -4, 0, 43)
  .getPoints(12);
const VERITY_TEETH = new Phaser.Curves.Path(-24, -1)
  .quadraticBezierTo(24, -1, 0, 8)
  .quadraticBezierTo(-24, -1, 0, 31)
  .getPoints(12);

export function makeTarget(scene: Phaser.Scene, x: number, y: number,
  type: MouseType = 'normal', look: MouseLook = 'standard'): MouseAppearance {
  return getTheme() === 'sea' ? makeFish(scene, x, y, type) : makeMouse(scene, x, y, type, look);
}

function makeFish(scene: Phaser.Scene, x: number, y: number, type: MouseType): MouseAppearance {
  const fish = scene.add.container(x, y).setName(`sea-${type}`);
  const angry = type === 'decoy';
  const [body, fin, line, belly] = type === 'golden' ? [0xf5bd43, 0xd8872f, 0x865223, 0xffe6a3]
    : angry ? [0xe6794a, 0xc6533f, 0x742f36, 0xffba83]
    : type === 'friendly' ? [0x70cdb3, 0x36a794, 0x25616a, 0xcdf4da]
    : [0x65bfe5, 0x4398cc, 0x235276, 0xbfeafb];
  const art = scene.add.graphics();
  art.fillStyle(0x443d32, 0.18).fillEllipse(0, 19, 88, 23);
  const tail = [{ x: -27, y: -16 }, { x: -53, y: -38 }, { x: -50, y: -16 },
    { x: -54, y: 7 }, { x: -25, y: -7 }];
  const dorsal = angry
    ? [{ x: -30, y: -32 }, { x: -21, y: -56 }, { x: -12, y: -47 }, { x: -5, y: -65 },
      { x: 7, y: -49 }, { x: 15, y: -56 }, { x: 21, y: -36 }]
    : [{ x: -29, y: -32 }, { x: -15, y: -52 }, { x: 0, y: -53 }, { x: 17, y: -36 }];
  for (const shape of [tail, dorsal]) {
    const points = shape.map(({ x, y }) => new Phaser.Math.Vector2(x, y));
    art.fillStyle(fin).fillPoints(points, true).lineStyle(2.5, line).strokePoints(points, true);
  }
  art.fillStyle(body).fillEllipse(4, -13, 88, 65).lineStyle(2.5, line).strokeEllipse(4, -13, 88, 65);
  art.fillStyle(belly).fillEllipse(14, 2, 60, 27);
  art.fillStyle(fin).fillEllipse(-13, -3, 22, 14).lineStyle(2, line, 0.7)
    .lineBetween(-21, -2, -11, 0).lineBetween(-21, -6, -8, -5);
  art.lineStyle(2, line, 0.55).beginPath().moveTo(-1, -28).lineTo(-4, -20).lineTo(-3, -12).strokePath();
  art.fillStyle(0xfffcf4).fillEllipse(22, -22, 22, 23)
    .fillStyle(0x19353f).fillCircle(25, -21, 6.5)
    .fillStyle(0xffffff).fillCircle(27, -24, 2.4);
  art.lineStyle(2.8, line).beginPath().moveTo(28, angry ? 2 : -1)
    .lineTo(34, angry ? -2 : 3).lineTo(40, angry ? 1 : -2).strokePath();
  if (angry) art.lineStyle(5, line).lineBetween(13, -33, 32, -25);
  fish.add(art);
  if (type === 'golden') addStar(fish, scene);
  if (type === 'friendly') {
    fish.add(makeMagicFlower(scene, 39, -38));
    fish.add(makeFriendlyHeart(scene, 0, -57));
  }
  return { object: fish, helmet: type === 'helmet' ? addHelmet(fish, scene) : undefined };
}

export function makeMouse(scene: Phaser.Scene, x: number, y: number,
  type: MouseType = 'normal', look: MouseLook = 'standard'): MouseAppearance {
  if (look === 'verity') {
    if (type !== 'decoy' && type !== 'friendly') return makeVerity(scene, x, y, type);
    look = 'standard';
  }
  const mouse = scene.add.container(x, y);
  const isDecoy = type === 'decoy';
  const isGolden = type === 'golden';
  const pattern = !isDecoy && !isGolden && look !== 'standard' && look !== 'meme67' ? look : undefined;
  const palette = pattern && LOOK_COLORS[pattern];
  const bodyColor = isDecoy ? 0xc85b3d : isGolden ? 0xe9bd4c : palette?.fur ?? COLORS.mouseBody;
  const outlineColor = isDecoy ? 0x883b30 : palette?.outline ?? 0xa59585;
  mouse.add(scene.add.ellipse(0, 18, 90, 27, COLORS.holeInner).setAlpha(0.18));
  if (isDecoy) {
    for (const side of [-1, 1]) {
      const angle = side * 28;
      mouse.add(scene.add.ellipse(side * 33, -34, 38, 19, bodyColor)
        .setAngle(angle).setStrokeStyle(2, outlineColor));
      mouse.add(scene.add.ellipse(side * 36, -34, 22, 8, 0xf19a7d).setAngle(angle));
    }
  } else {
    for (const side of [-1, 1]) {
      const splitEar = pattern === 'split' && side > 0;
      const earFur = splitEar ? SPLIT_FUR : palette?.ear ?? bodyColor;
      const innerEar = splitEar ? 0xbab0ca : isGolden ? 0xffe18a : palette?.innerEar ?? COLORS.mouseEar;
      mouse.add(scene.add.circle(side * 29, -30, 22, earFur).setStrokeStyle(2, outlineColor));
      mouse.add(scene.add.circle(side * 29, -30, 14, innerEar));
      if (pattern === 'starry') mouse.add(scene.add.star(side * 30, -32, 5, 3.4, 8, COSMETIC_STAR));
    }
  }
  mouse.add(scene.add.ellipse(0, -4, 80, 76, bodyColor).setStrokeStyle(2, outlineColor));
  if (pattern) mouse.add(drawLook(scene, pattern));
  mouse.add(scene.add.ellipse(0, 12, 52, 32, palette?.muzzle ?? COLORS.cream));
  if (pattern === 'split') {
    const tint = scene.add.graphics().fillStyle(0xd0c3dc);
    fillRightHalf(tint, 12, 26, 16);
    mouse.add(tint);
  }
  if (!isDecoy) {
    if (pattern === 'spotted' || pattern === 'starry') {
      mouse.add(scene.add.circle(-14, -12, 8, 0xf6efde));
      mouse.add(scene.add.circle(14, -12, 8, 0xf6efde));
    }
    mouse.add(scene.add.circle(-14, -12, 6, COLORS.mouseEye));
    mouse.add(scene.add.circle(14, -12, 6, COLORS.mouseEye));
    mouse.add(scene.add.circle(-16, -14, 2, 0xffffff));
    mouse.add(scene.add.circle(12, -14, 2, 0xffffff));
  }
  mouse.add(scene.add.ellipse(-25, 4, 13, 7, COLORS.mouseEar));
  mouse.add(scene.add.ellipse(25, 4, 13, 7, COLORS.mouseEar));
  mouse.add(scene.add.ellipse(0, 5, 13, 10, COLORS.pink));
  const whiskers = scene.add.graphics().lineStyle(2, COLORS.muted, 0.7);
  whiskers.lineBetween(-18, 8, -42, 3).lineBetween(-18, 13, -43, 16);
  whiskers.lineBetween(18, 8, 42, 3).lineBetween(18, 13, 43, 16);
  if (isDecoy || type === 'friendly') whiskers.lineBetween(0, 10, 0, 14);
  else whiskers.lineBetween(0, 10, 0, 17).lineBetween(-5, 17, 5, 17);
  mouse.add(whiskers);
  if (look === 'meme67') {
    addRaisedPaw(scene, mouse, -34, 11, '6');
    addRaisedPaw(scene, mouse, 34, 23, '7');
  } else {
    mouse.add(scene.add.ellipse(-24, 28, 20, 12, COLORS.cream));
    mouse.add(scene.add.ellipse(24, 28, 20, 12, COLORS.cream));
  }
  if (isDecoy) mouse.add(makeDecoyExpression(scene));
  if (type === 'friendly') {
    const smile = scene.add.graphics().setName('friendly-smile').lineStyle(2.2, COLORS.mouseEye);
    smile.beginPath().moveTo(-8, 15).lineTo(-5, 18).lineTo(0, 20).lineTo(5, 18).lineTo(8, 15).strokePath();
    mouse.add(smile);
    mouse.add(makeMagicFlower(scene, 38, -39));
    mouse.add(makeFriendlyHeart(scene, 0, -48));
  }
  if (type === 'golden') addStar(mouse, scene);
  const helmet = type === 'helmet' ? addHelmet(mouse, scene) : undefined;
  return { object: mouse, helmet };
}

function makeVerity(scene: Phaser.Scene, x: number, y: number, type: 'normal' | 'golden' | 'helmet'): MouseAppearance {
  const mouse = scene.add.container(x, y).setName('verity');
  const ink = 0x201c17;
  const [face, shade, outerEar, innerEar, earLight, rim] = type === 'golden'
    ? [0xe9bd4c, 0xd4a03e, 0xe9bd4c, 0xdbae46, 0xffe18a, 0xa57936]
    : [0xffeb3b, 0xdac13c, 0xf6d84e, 0xe4bf40, 0xffe983, 0xa59532];
  const art = scene.add.graphics()
    .fillStyle(COLORS.holeInner, 0.18).fillEllipse(0, 18, 90, 27);
  for (const ear of [-29, 29]) {
    art.fillStyle(outerEar).fillCircle(ear, -32, 19)
      .lineStyle(2, rim).strokeCircle(ear, -32, 19)
      .fillStyle(innerEar).fillCircle(ear, -33, 12)
      .fillStyle(earLight).fillCircle(ear - 1, -35, 9);
  }
  art.fillStyle(shade).fillEllipse(0, -6, 80, 78)
    .fillStyle(face).fillEllipse(0, -8, 77, 73)
    .lineStyle(2, rim).strokeEllipse(0, -6, 80, 78)
    .fillStyle(ink).fillEllipse(-14, -18, 9, 14).fillEllipse(14, -18, 9, 14)
    .fillPoints(VERITY_SMILE, true)
    .fillStyle(0xfffdf4).fillPoints(VERITY_TEETH, true)
    .lineStyle(1.7, ink).lineBetween(-12, 2, -11, 12)
    .lineBetween(0, 3, 0, 16).lineBetween(12, 2, 11, 12);
  mouse.add(art);
  if (type === 'golden') addStar(mouse, scene);
  return { object: mouse, helmet: type === 'helmet' ? addHelmet(mouse, scene) : undefined };
}

function makeDecoyExpression(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const face = scene.add.graphics().setName('decoy-expression');
  face.fillStyle(COLORS.mouseEye).fillEllipse(-14, -10, 12, 6).fillEllipse(14, -10, 12, 6);
  face.fillStyle(COLORS.cream).fillCircle(-12, -10.5, 1.25).fillCircle(12, -10.5, 1.25);
  face.lineStyle(6, COLORS.mouseEye).lineBetween(-24, -28, -7, -18).lineBetween(24, -28, 7, -18);
  face.lineStyle(2.5, COLORS.mouseEye).beginPath().moveTo(-8, 21).lineTo(-5, 18)
    .lineTo(0, 16).lineTo(5, 18).lineTo(8, 21).strokePath();
  return face;
}

function makeNoTouch(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const ink = 0x9f3745;
  const sign = scene.add.graphics().setPosition(x, y).setName('no-touch');
  sign.fillStyle(COLORS.cream).fillCircle(0, 0, 14)
    .lineStyle(2.5, ink).strokeCircle(0, 0, 11);
  sign.fillStyle(COLORS.ink).fillRoundedRect(-4, -2, 8, 9, 3)
    .fillRoundedRect(-5, -5, 2.3, 7, 1).fillRoundedRect(-2, -8, 2.3, 8, 1)
    .fillRoundedRect(1, -7, 2.3, 7, 1).fillRoundedRect(4, -5, 2.3, 7, 1)
    .fillCircle(-5, 2, 2.5);
  sign.lineStyle(4.6, COLORS.cream).lineBetween(-7.5, 7.5, 7.5, -7.5);
  sign.lineStyle(2.9, ink).lineBetween(-7.5, 7.5, 7.5, -7.5);
  return sign;
}

function addRaisedPaw(scene: Phaser.Scene, mouse: Phaser.GameObjects.Container, x: number, y: number, digit: string): void {
  const palm = scene.add.container(x, y);
  palm.add(scene.add.ellipse(-Math.sign(x) * 7, 6, 20, 12, 0xe7d1b3));
  const paw = scene.add.graphics().fillStyle(0x846957).fillEllipse(0, 1, 24, 20)
    .fillCircle(-7, -5, 5).fillCircle(0, -8, 5).fillCircle(7, -5, 5);
  paw.fillStyle(0xfff0d7).fillEllipse(0, 1, 21, 17)
    .fillCircle(-7, -5, 3.5).fillCircle(0, -8, 3.5).fillCircle(7, -5, 3.5);
  palm.add(paw);
  palm.add(scene.add.text(0, 1, digit, {
    fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: '19px', fontStyle: 'bold', color: '#30231d', resolution: 2,
  }).setOrigin(0.5));
  mouse.add(palm);
}

function fillRightHalf(art: Phaser.GameObjects.Graphics, y: number, radiusX: number, radiusY: number): void {
  const segments = 18;
  const points = Array.from({ length: segments + 1 }, (_, index) => {
    const angle = (index / segments - 0.5) * Math.PI;
    return new Phaser.Math.Vector2(radiusX * Math.cos(angle), y + radiusY * Math.sin(angle));
  });
  art.fillPoints(points, true);
}

function drawGradient(art: Phaser.GameObjects.Graphics): void {
  const { Color } = Phaser.Display;
  const from = Color.IntegerToColor(GRADIENT_TOP);
  const to = Color.IntegerToColor(LOOK_COLORS.rosy.fur);
  const bands = 24;
  const edge = (index: number) => {
    const angle = index * Math.PI / bands;
    return { x: 39 * Math.sin(angle), y: -4 - 37 * Math.cos(angle) };
  };
  for (let index = 0; index < bands; index++) {
    const top = edge(index);
    const bottom = edge(index + 1);
    const shade = Color.Interpolate.ColorWithColor(from, to, bands, index).color;
    art.fillStyle(shade).fillTriangle(-top.x, top.y, top.x, top.y, bottom.x, bottom.y)
      .fillTriangle(-top.x, top.y, bottom.x, bottom.y, -bottom.x, bottom.y);
  }
}

function drawLook(scene: Phaser.Scene, look: PatternLook): Phaser.GameObjects.Graphics | Phaser.GameObjects.Container {
  const art = scene.add.graphics().setName('mouse-look');
  switch (look) {
    case 'spotted':
      art.fillStyle(0x44373c).fillEllipse(-17, -13, 30, 33).fillEllipse(17, -13, 30, 33);
      break;
    case 'freckles':
      art.fillStyle(0x603824).fillCircle(-17, -26, 6).fillCircle(3, -30, 7).fillCircle(20, -23, 5)
        .fillCircle(-30, -10, 5).fillCircle(32, -8, 6).fillCircle(-27, 16, 5).fillCircle(29, 15, 5);
      break;
    case 'rosy':
      drawGradient(art);
      break;
    case 'striped':
      art.fillStyle(0x3f3741).fillTriangle(-5, -40, 4, -40, 0, -20);
      for (const side of [-1, 1]) {
        art.fillTriangle(side * 12, -38, side * 22, -34, side * 12, -21)
          .fillTriangle(side * 34, -22, side * 37, -13, side * 24, -12)
          .fillTriangle(side * 37, -5, side * 37, 5, side * 24, 2);
      }
      break;
    case 'fluffy':
      art.fillStyle(0xf5fbff);
      for (const [x, y] of [[-17, -22], [14, -24], [26, 5]]) {
        art.fillEllipse(x, y, 24, 13).fillCircle(x - 5, y - 4, 6).fillCircle(x + 2, y - 6, 7);
      }
      break;
    case 'starry':
      art.fillStyle(0x9cbbe8).fillCircle(-27, -20, 2.2).fillCircle(27, -20, 2.2)
        .fillCircle(-27, 10, 2.2).fillCircle(27, 10, 2.2);
      return scene.add.container(0, 0, [art, scene.add.star(0, -26, 5, 6, 14, COSMETIC_STAR)]);
    case 'split':
      fillRightHalf(art.fillStyle(SPLIT_FUR), -4, 39, 37);
      break;
  }
  return art;
}

export function makeUsefulItem(scene: Phaser.Scene, x: number, y: number,
  type: UsefulItemType): Phaser.GameObjects.Container {
  const item = scene.add.container(x, y).setDepth(2);
  if (type === 'cheese') {
    const wedge = scene.add.graphics().fillStyle(0xf2c84b).lineStyle(3, 0xb77b2a);
    const points = [
      new Phaser.Math.Vector2(-34, 20),
      new Phaser.Math.Vector2(-28, -18),
      new Phaser.Math.Vector2(34, 8),
      new Phaser.Math.Vector2(30, 21),
    ];
    wedge.fillPoints(points, true).strokePoints(points, true);
    item.add(wedge);
    item.add([
      scene.add.circle(-14, 4, 5, 0xc98e32),
      scene.add.circle(8, 10, 4, 0xc98e32),
      scene.add.circle(3, -8, 3, 0xc98e32),
    ]);
  } else if (type === 'bigCheese') {
    item.add(scene.add.ellipse(0, 6, 86, 50, 0xe3a451).setStrokeStyle(3, 0xb77b2a));
    item.add(scene.add.ellipse(0, -5, 86, 46, 0xffd766).setStrokeStyle(3, 0xb77b2a));
    item.add(scene.add.ellipse(0, -5, 74, 35, 0xffe78a));
    item.add([
      scene.add.circle(-22, -6, 6, 0xd39438),
      scene.add.circle(2, -14, 4, 0xd39438),
      scene.add.circle(21, -2, 7, 0xd39438),
      scene.add.circle(-2, 6, 5, 0xd39438),
      scene.add.ellipse(-13, 20, 10, 5, 0xc48330),
    ]);
  } else if (type === 'shield') {
    item.add(makeShield(scene, 0, 0));
  } else if (type === 'glasses') {
    item.add(scene.add.ellipse(0, 0, 72, 50, COLORS.cream, 0.35));
    const glasses = scene.add.graphics().fillStyle(0xe2cbed, 0.92)
      .fillRoundedRect(-29, -9, 24, 20, 7).fillRoundedRect(5, -9, 24, 20, 7)
      .lineStyle(4, 0x674579)
      .strokeRoundedRect(-29, -9, 24, 20, 7).strokeRoundedRect(5, -9, 24, 20, 7)
      .lineBetween(-5, -3, 5, -3);
    item.add(glasses);
    item.add(scene.add.star(23, -18, 4, 3, 8, COLORS.accent));
    item.add(scene.add.star(-26, 17, 4, 2, 5, COLORS.cream));
  } else if (type === 'clover') {
    const stem = scene.add.graphics().lineStyle(4, 0x386135);
    stem.beginPath().moveTo(1, 3).lineTo(-2, 15).lineTo(-10, 23).strokePath();
    item.add(stem);
    for (const x of [-11, 11]) {
      for (const y of [-12, 9]) {
        item.add(scene.add.ellipse(x, y, 22, 26, y < 0 ? 0x80bc5a : 0x66a64d)
          .setAngle(x * y > 0 ? -35 : 35).setStrokeStyle(2, 0x386135));
      }
    }
    item.add(scene.add.circle(0, -1, 3, 0xbcd876));
  } else if (type === 'coin') {
    item.add(makeCheeseCoin(scene, 0, 0));
  } else if (type === 'flower') {
    item.add(makeMagicFlower(scene, 0, -2).setScale(1.15));
  } else {
    const heart = scene.add.graphics().fillStyle(0xe35469).lineStyle(3, 0x9f3447);
    heart.fillCircle(-11, -8, 13).fillCircle(11, -8, 13);
    heart.fillTriangle(-23, -5, 23, -5, 0, 22);
    heart.lineBetween(-23, -7, 0, 22).lineBetween(23, -7, 0, 22);
    item.add(heart);
    item.add(scene.add.circle(-11, -9, 3, 0xffc7cf).setAlpha(0.9));
  }
  return item;
}

export function makeMagicFlower(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
  const flower = scene.add.container(x, y);
  flower.add(scene.add.circle(0, -7, 23, 0xffefad, 0.47));
  const petals = scene.add.graphics().lineStyle(4, 0x4d7946)
    .lineBetween(1, 2, -3, 21).fillStyle(0x68a85c).fillEllipse(2, 13, 14, 7);
  petals.fillStyle(0x9454a2);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    petals.fillCircle(Math.cos(angle) * 11, Math.sin(angle) * 11 - 7, 7);
  }
  petals.fillStyle(0xffd568).fillCircle(0, -7, 7).fillStyle(COLORS.cream).fillCircle(-2, -9, 2.5);
  flower.add([petals, scene.add.star(17, -21, 4, 2, 5, COLORS.cream)]);
  return flower;
}

function makeFriendlyHeart(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const heart = scene.add.graphics().setPosition(x, y);
  heart.fillStyle(COLORS.cream).fillCircle(0, 0, 13);
  heart.fillStyle(0xb94262).fillCircle(-4, -2, 5).fillCircle(4, -2, 5)
    .fillTriangle(-8, 1, 8, 1, 0, 9);
  return heart;
}

export function makeCheeseCoin(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const coin = scene.add.graphics().setPosition(x, y);
  coin.fillStyle(0x976027).fillCircle(0, 3, 25);
  coin.fillStyle(0xffcb54).fillCircle(0, 0, 24);
  coin.lineStyle(2, 0xd18e36).strokeCircle(0, 0, 19);
  const wedge = [
    new Phaser.Math.Vector2(-12, 8), new Phaser.Math.Vector2(-13, -1),
    new Phaser.Math.Vector2(-6, -11), new Phaser.Math.Vector2(13, -1),
    new Phaser.Math.Vector2(12, 7),
  ];
  coin.fillStyle(0xffec9d).fillPoints(wedge, true)
    .lineStyle(2, 0x9c6029).strokePoints(wedge, true).lineBetween(-13, -1, 13, -1);
  coin.fillStyle(0xa96728).fillCircle(-5, 3, 2.2).fillCircle(5, 2, 1.8).fillCircle(-3, -5, 1.6);
  return coin;
}

export function makePredictionMarker(scene: Phaser.Scene, x: number, y: number, radius: number,
  type: MouseType): Phaser.GameObjects.Container {
  const marker = scene.add.container(x, y).setDepth(3);
  marker.add(scene.add.circle(0, 0, radius, 0x674579));
  marker.add(scene.add.circle(0, 0, radius - 3, COLORS.cream));
  const icon = scene.add.graphics().setScale(1.55);
  marker.add(icon);
  switch (type) {
    case 'normal':
      if (getTheme() === 'sea') {
        icon.fillStyle(0x296f9c).fillTriangle(-4, 0, -10, -5, -10, 5).fillEllipse(2, 0, 16, 11)
          .fillStyle(COLORS.cream).fillCircle(6, -1, 1.4);
      } else {
        icon.fillStyle(COLORS.holeInner).fillCircle(-5, -5, 4).fillCircle(5, -5, 4).fillEllipse(0, 2, 15, 13);
        icon.fillStyle(COLORS.cream).fillCircle(-2.7, 1, 1).fillCircle(2.7, 1, 1);
      }
      break;
    case 'decoy':
      marker.add(makeNoTouch(scene, 0, 0).setScale(1.23));
      break;
    case 'friendly':
      marker.add(makeFriendlyHeart(scene, -6, -1).setScale(0.85));
      marker.add(makeMagicFlower(scene, 8, 3).setScale(0.49));
      break;
    case 'golden':
      marker.add(scene.add.star(0, 0, 5, 7, 14, 0xffc44d).setStrokeStyle(2, COLORS.holeInner));
      break;
    case 'helmet':
      icon.fillStyle(0x31536a).fillRoundedRect(-7, -8, 14, 13, 5).fillRoundedRect(-9, 2, 18, 5, 2);
      icon.fillStyle(COLORS.cream).fillRect(-1, -7, 2, 8);
      break;
  }
  return marker;
}

export function makeShield(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const shield = scene.add.graphics().setPosition(x, y);
  const outline = [
    new Phaser.Math.Vector2(0, -24), new Phaser.Math.Vector2(24, -16),
    new Phaser.Math.Vector2(22, 6), new Phaser.Math.Vector2(14, 18),
    new Phaser.Math.Vector2(0, 27), new Phaser.Math.Vector2(-14, 18),
    new Phaser.Math.Vector2(-22, 6), new Phaser.Math.Vector2(-24, -16),
  ];
  shield.fillStyle(0x6a9ba9).fillPoints(outline, true)
    .lineStyle(3, 0x365c68).strokePoints(outline, true);
  shield.fillStyle(COLORS.cream).fillCircle(0, 0, 9);
  shield.fillStyle(COLORS.accent).fillCircle(0, 0, 5);
  return shield;
}

function addStar(mouse: Phaser.GameObjects.Container, scene: Phaser.Scene): void {
  mouse.add(scene.add.star(44, -68, 5, 8, 18, 0xffdd45)
    .setStrokeStyle(3, 0xfff8e9));
}

function addHelmet(mouse: Phaser.GameObjects.Container, scene: Phaser.Scene): Phaser.GameObjects.Container {
  const helmet = scene.add.container(0, -53);
  helmet.add(scene.add.ellipse(0, 0, 74, 30, 0x3479b7).setStrokeStyle(3, 0xeaf5ff));
  helmet.add(scene.add.rectangle(0, 8, 86, 7, 0x235887).setStrokeStyle(2, 0xeaf5ff));
  helmet.add(scene.add.rectangle(-25, 4, 5, 14, 0xeaf5ff));
  mouse.add(helmet);
  return helmet;
}
