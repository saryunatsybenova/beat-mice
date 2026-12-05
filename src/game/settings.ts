/** Правила и сложность. Параметры с суффиксом Ms задаются в миллисекундах. */
export const BALANCE = {
  hitPoints: 1,
  missLives: 1,
  startLives: 5,
  gridCols: 3,
  gridRows: 3,
  mouseHitRadius: 58,
  phaseScores: { 1: 0, 2: 10, 3: 50, 4: 120, 5: 200 },
  phase5SpawnMultiplier: 0.8,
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
    1: { spawnIntervalMs: 1_400, mouseVisibleMs: 1_400 },
    2: { spawnIntervalMs: 1_100, mouseVisibleMs: 1_000 },
  },
} as const;

export const MOUSE_LOOKS = {
  standard: 'Стандартный',
  spotted: 'Панда',
  freckles: 'Печенька',
  rosy: 'Градиент',
  striped: 'Зебра',
  fluffy: 'Облачко',
  starry: 'Звездочёт',
  split: 'Половинка',
  meme67: '67',
} as const;

export const PERSONAL_TASKS = [
  { id: 'firstCatches', title: 'Первые успехи', metric: 'normal', goal: 30, label: 'Обычные мыши', reward: 'spotted' },
  { id: 'goldenCatch', title: 'Золотой улов', metric: 'golden', goal: 10, label: 'Золотые мыши', reward: 'freckles' },
  { id: 'steadyAim', title: 'Меткий садовник', metric: 'streak', goal: 10, label: 'Серия', reward: 'rosy' },
  { id: 'hardNut', title: 'Крепкий орешек', metric: 'helmet', goal: 15, label: 'Мыши в касках', reward: 'striped' },
  { id: 'gardenHelp', title: 'Помощь сада', metric: 'items', goal: 12, label: 'Полезные предметы', reward: 'fluffy' },
  { id: 'gardenMaster', title: 'Мастер сада', metric: 'score', goal: 200, label: 'Очки за партию', reward: 'starry' },
] as const;

export const GARDEN_REWARDS = [
  { id: 'flowerbed', title: 'Клумба с цветами', threshold: 100 },
  { id: 'bench', title: 'Скамейка', threshold: 250 },
  { id: 'fountain', title: 'Небольшой фонтан', threshold: 500 },
  { id: 'hedgehogHome', title: 'Домик для ёжика', threshold: 800 },
  { id: 'sleepingCat', title: 'Спящий кот', threshold: 1200 },
  { id: 'fireflies', title: 'Светлячки и вечернее освещение', threshold: 1800 },
] as const;

export const GARDEN_VISITORS = {
  firstWaitAppearances: 6,
  nextWaitAppearances: { min: 12, max: 18 },
  typesByStage: {
    1: [],
    2: ['butterfly'],
    3: ['butterfly', 'hedgehog', 'cat', 'koala'],
    4: ['butterfly', 'hedgehog', 'cat', 'koala'],
    5: ['butterfly', 'hedgehog', 'cat', 'koala'],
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
