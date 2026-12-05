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
export const HOLE_RADIUS = 58;

export const EVENT_ACCENTS = {
  goldRush: { rimColor: 0xffce42, rimOutline: 0xa2651c, textColor: 0x77501b },
  invasion: { rimColor: 0xf87945, rimOutline: 0xa43d28, textColor: 0x8c2423 },
} as const;
