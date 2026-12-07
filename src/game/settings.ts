/** Правила и сложность. Параметры с суффиксом Ms задаются в миллисекундах. */
const PHASE_2_TIMING = { spawnIntervalMs: 1_100, mouseVisibleMs: 1_000 };
const PHASE_5_TIMING = { ...PHASE_2_TIMING, spawnIntervalMs: PHASE_2_TIMING.spawnIntervalMs * 0.8 };
const LATE_PHASE_SPAWN_MULTIPLIER = 0.85;
const PHASE_6_TIMING = { ...PHASE_5_TIMING, spawnIntervalMs: PHASE_5_TIMING.spawnIntervalMs * LATE_PHASE_SPAWN_MULTIPLIER };
const PHASE_7_TIMING = {
  spawnIntervalMs: PHASE_6_TIMING.spawnIntervalMs * LATE_PHASE_SPAWN_MULTIPLIER,
  mouseVisibleMs: PHASE_5_TIMING.mouseVisibleMs * 0.9,
};
const LATE_PHASE_VISIBILITY_MULTIPLIER = 0.95;

function nextPhaseTiming(previous: typeof PHASE_7_TIMING): typeof PHASE_7_TIMING {
  return {
    spawnIntervalMs: previous.spawnIntervalMs * LATE_PHASE_SPAWN_MULTIPLIER,
    mouseVisibleMs: previous.mouseVisibleMs * LATE_PHASE_VISIBILITY_MULTIPLIER,
  };
}

const PHASE_8_TIMING = nextPhaseTiming(PHASE_7_TIMING);
const PHASE_9_TIMING = nextPhaseTiming(PHASE_8_TIMING);
export const MOUSE_CATCHER_TROPHY = { stage: 10, score: 1_000 } as const;

export const BALANCE = {
  hitPoints: 1,
  missLives: 1,
  startLives: 5,
  gridCols: 3,
  gridRows: 3,
  mouseHitRadius: 58,
  streakThreshold: 5,
  streakMultiplier: 2,
  falseMouseHitRadius: 118,
  usefulItemHitRadius: 48,
  phase2MouseChances: {
    normal: 0.55,
    decoy: 0.2,
    golden: 0.1,
    helmet: 0.15,
  },
  goldenHitPoints: 5,
  goldenMouseHitRadius: 104,
  helmetHitPoints: 3,
  helmetHitRadius: 94,
  helmetVisibleTimeMultiplier: 1.5,
  phaseTransitionMs: 1_200,
  phase3FirstItemAppearances: 3,
  usefulItemWaitMinAppearances: 10,
  usefulItemWaitMaxAppearances: 14,
  usefulItemVisibleAppearances: 4,
  friendlyMouseLifeGain: 1,
  healingCooldownAppearances: 20,
  cheeseCoinBonus: 10,
  cloverConversions: 3,
  glassesPredictions: 10,
  glassesWarningMs: 300,
  shieldCharges: 1,
  cheeseBlockAppearances: 5,
  cheeseBlockedHoles: { cheese: 1, bigCheese: 3 },
  phaseShakeMs: 300,
  phaseShakeAmplitude: 4,
  phaseSignalMs: 280,
  phaseSignalSoundEnabled: true,
  phase2TintAlpha: 0.08,
  phases: {
    1: { scoreThreshold: 0, spawnIntervalMs: 1_400, mouseVisibleMs: 1_400 },
    2: { scoreThreshold: 10, ...PHASE_2_TIMING },
    3: { scoreThreshold: 50, ...PHASE_2_TIMING },
    4: { scoreThreshold: 120, ...PHASE_2_TIMING },
    5: { scoreThreshold: 200, ...PHASE_5_TIMING },
    6: { scoreThreshold: 300, ...PHASE_6_TIMING },
    7: { scoreThreshold: 450, ...PHASE_7_TIMING },
    8: { scoreThreshold: 650, ...PHASE_8_TIMING },
    9: { scoreThreshold: 800, ...PHASE_9_TIMING },
    10: { scoreThreshold: MOUSE_CATCHER_TROPHY.score, ...nextPhaseTiming(PHASE_9_TIMING) },
  },
} as const;

export const MOUSE_LOOKS = {
  standard: 'look.standard',
  spotted: 'look.spotted',
  freckles: 'look.freckles',
  rosy: 'look.rosy',
  striped: 'look.striped',
  fluffy: 'look.fluffy',
  starry: 'look.starry',
  split: 'look.split',
  meme67: 'look.meme67',
  verity: 'look.verity',
} as const;

export const PERSONAL_TASKS = [
  { id: 'firstCatches', metric: 'normal', goal: 30, reward: 'spotted' },
  { id: 'goldenCatch', metric: 'golden', goal: 10, reward: 'freckles' },
  { id: 'steadyAim', metric: 'streak', goal: 10, reward: 'rosy' },
  { id: 'hardNut', metric: 'helmet', goal: 15, reward: 'striped' },
  { id: 'gardenHelp', metric: 'items', goal: 12, reward: 'fluffy' },
  { id: 'gardenMaster', metric: 'score', goal: 200, reward: 'starry' },
  { id: 'streak67', metric: 'streak', goal: 67, reward: 'meme67' },
  { id: 'verityChallenge', metric: 'scoreWithoutDecoys', goal: 800, reward: 'verity' },
  { id: 'splitChallenge', metric: 'scoreWithoutLifeLoss', goal: 600, reward: 'split' },
] as const;

export const GARDEN_REWARDS = [
  { id: 'flowerbed', threshold: 100 },
  { id: 'bench', threshold: 250 },
  { id: 'fountain', threshold: 500 },
  { id: 'hedgehogHome', threshold: 800 },
  { id: 'sleepingCat', threshold: 1200 },
  { id: 'fireflies', threshold: 1800 },
] as const;

// Includes the full rotation of the artwork and the ground shadow.
const ROLLING_VISITOR = { durationMs: 4_500, turns: 6, extent: { side: 27, above: 27, below: 27 } } as const;

export const GARDEN_VISITORS = {
  firstWaitAppearances: 6,
  nextWaitAppearances: { min: 12, max: 18 },
  winterTypes: ['mandarin', 'shawarma', 'dumpling'],
  rolling: ROLLING_VISITOR,
  typesByStage: {
    1: [],
    2: ['butterfly'],
    3: ['butterfly', 'hedgehog', 'cat', 'koala'],
  },
  minRouteScale: 0.68,
  entryMargin: 66,
  edgeFadeDistance: 16,
  targetFadeDistance: 12,
  routePadding: 4,
  // Габариты целей от их точки привязки при масштабе 1, с учётом счётчиков.
  targetExtents: {
    mouse: { side: 65, above: 88, below: 35 },
    item: { side: 47, above: 35, below: 50 },
    cover: { side: 59, above: 22, below: 38 },
    prediction: { side: 22, above: 22, below: 22 },
    fading: { side: 65, above: 88, below: 50 },
  },
  // Габариты включают движение крыльев, шаги, хвост и тень.
  butterfly: { durationMs: 4_500, flapMs: 180, extent: { side: 24, above: 23, below: 23 } },
  hedgehog: { durationMs: 3_400, stepMs: 155, extent: { side: 31, above: 31, below: 13 } },
  cat: { durationMs: 6_500, stepMs: 340, glanceAt: [0.34, 0.71], glanceDuration: 0.13,
    extent: { side: 55, above: 36, below: 15 } },
  koala: { durationMs: 5_200, stepMs: 260, extent: { side: 36, above: 38, below: 15 } },
  mandarin: ROLLING_VISITOR, shawarma: ROLLING_VISITOR, dumpling: ROLLING_VISITOR,
} as const;

export const GARDEN_EVENTS = {
  firstWaitAppearances: 15,
  nextWaitAppearances: { min: 20, max: 30 },
  durationAppearances: 10,
  warningMs: 1_000,
  maxSameInARow: 2,
  goldRushMouseWeights: { normal: 20, decoy: 20, golden: 45, helmet: 15 },
  normalGoldenLimit: 1,
  goldRushGoldenLimit: 3,
  invasionSpawnMultiplier: 0.5,
  invasionSignalMs: 185,
  invasionSignalFrequencies: [392, 523],
} as const;

export const GARDEN_EVENT_EFFECTS = {
  maxSprites: 36,
  goldRush: {
    intro: { perSide: 9, durationMs: 720, inset: 14 },
    edge: { minIntervalMs: 850, maxIntervalMs: 1_450, durationMs: 570, inset: 17 },
    mouse: { durationMs: 480, sideOffset: 49 },
  },
  invasion: {
    shake: { durationMs: 160, amplitude: 5 },
    tracks: { perSide: 7, stepDelayMs: 85, durationMs: 580, inset: 11, spacing: 27 },
  },
} as const;
