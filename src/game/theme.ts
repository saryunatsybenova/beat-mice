// Длительность анимаций, мс
export const ANIMATION = {
  appear: 150, hide: 120, feedback: 500, button: 90,
  phaseText: 240, phaseTextHold: 420, phaseWave: 850,
  eventTitleFade: 130, eventTitleHold: 550,
};
export const COLORS = {
  ground: 0xc7dfa3, grass: 0xaccd84, leaf: 0x6c9858,
  phase2Tint: 0xd78b56,
  phase4Tint: 0xb78bb2,
  phase5Tint: 0xc47c66,
  holeRim: 0xb98a62, holeInner: 0x654635, soil: 0xd7aa7c,
  mouseBody: 0xc4b4a2, mouseEar: 0xe6b2b0, mouseEye: 0x42382f,
  cream: 0xfff8e9, ink: 0x493e32, muted: 0x7a705b,
  button: 0x759b5a, buttonHover: 0x86ac69, buttonPressed: 0x5d8046,
  accent: 0xe3a451, pink: 0xd87881, emptyHeart: 0xded5c5,
};


export const CELL_SIZE = 200;

export const THEMES = ['summer', 'winter'] as const;
type Season = typeof THEMES[number];
type Theme = Season | 'sea';
const THEME_STORAGE_KEY = 'whack-a-mouse.theme';
let season: Season = 'summer';
let theme: Theme = 'summer';

export function applyTheme(value: Theme): void {
  theme = value;
  document.documentElement.dataset.theme = value;
}

export function readTheme(): void {
  let saved: string | null = null;
  try { saved = localStorage.getItem(THEME_STORAGE_KEY); } catch { /* Storage is optional. */ }
  season = saved === 'winter' ? 'winter' : 'summer';
  applyTheme(season);
}

export function selectTheme(value: Season): void {
  season = value;
  try { localStorage.setItem(THEME_STORAGE_KEY, value); } catch { /* Apply for this session. */ }
}

export function getTheme(): Theme { return theme; }
export function getSeason(): Season { return season; }

const PALETTES = {
  summer: {
    ...COLORS, hud: '#334e2b', streak: '#244622',
    stage: ['#334e2b', '#74411f', '#365730', '#593659', '#6d3427'],
  },
  winter: {
    ...COLORS,
    ground: 0xc3deed, grass: 0xe7f4fb, leaf: 0x749fb5,
    phase2Tint: 0x82bad8, phase4Tint: 0x9295cd, phase5Tint: 0x7094bf,
    soil: 0xfaffff, holeRim: 0x7197b0, holeInner: 0x2d4559,
    cream: 0xf7fcff, ink: 0x203b50, emptyHeart: 0xcfdee9,
    buttonPressed: 0x245574, hud: '#183f5c', streak: '#184d67',
    stage: ['#183f5c', '#224c66', '#235462', '#494267', '#32476f'],
  },
  sea: {
    ...COLORS,
    ground: 0x9fdae0, grass: 0xf0dda8, leaf: 0x5b9c8b,
    phase2Tint: 0x68bbae, phase4Tint: 0x8dd3ca, phase5Tint: 0x74a9d2,
    soil: 0xd7b67b, holeRim: 0xad895e, holeInner: 0x625747,
    cream: 0xf3ffff, ink: 0x153b49, emptyHeart: 0xc3dfdf,
    buttonPressed: 0x17606b, hud: '#134a58', streak: '#20524e',
    stage: ['#134a58', '#23535c', '#2d5749', '#494267', '#32476f'],
  },
};

export function getThemeColors() { return PALETTES[theme]; }

export const HOLE_RADIUS = 58;

export const EVENT_ACCENTS = {
  goldRush: { rimColor: 0xffce42, rimOutline: 0xa2651c, textColor: 0x77501b },
  invasion: { rimColor: 0xf87945, rimOutline: 0xa43d28, textColor: 0x8c2423 },
} as const;
