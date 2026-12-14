// Light and dark colours (1.2 step 3). Plain data, no React Native: tests/theme.test.ts checks it.
export const LIGHT = {
  bg: '#f7f6f2',
  card: '#ffffff',
  ink: '#121210',
  muted: '#706e65',
  line: '#e7e5de',
  soft: '#eeede7',
  danger: '#ae3630',
  // .empty-icon{color:#aaa69a}  .list-row .chev{color:#a8a599}
  faint: '#aaa69a',
  chevron: '#a8a599',
  // .grabber{background:#d6d3ca}  .upload-slot{border:1px dashed #bdb9ad}
  grabber: '#d6d3ca',
  dashed: '#bdb9ad',
  placeholder: '#a6a299',
  // #toast{background:#1c1c19}
  toast: '#1c1c19',
  // #viewer{background:#0b0b0b}
  viewer: '#0b0b0b',
  // dialog::backdrop{background:#17171366}
  backdrop: 'rgba(23,23,19,0.4)',
  // The round check is a white button on photos and cards alike: its ink never changes.
  checkInk: '#181818',
  checkDone: '#151513',
  // White controls that sit on cards in «Edit» (move, delete, − / +).
  dot: '#ffffff',
  glass: 'rgba(255,255,255,0.8)',
  // Long-press menu (iOS-like frosted list).
  menuGlass: 'rgba(255,255,255,0.72)',
  menuSep: 'rgba(60,60,67,0.29)',
  ctxDim: 'rgba(23,23,19,0.18)',
  // iOS date / time field.
  fill: 'rgba(118,118,128,0.12)',
  // Warning banner (reminders / calendar off, storage).
  warnBg: '#fff1cc',
  warnText: '#5e4c24',
  switchOn: '#121210',
  switchOff: '#d9d6cd',
  tourDim: 'rgba(18,18,16,0.62)',
  // Pro hero card art.
  heroA: '#efe6d1',
  heroB: '#f6f1e5',
  // «−50 %» badges: a dark chip with gold text in both modes.
  badge: '#121210',
  // 1.3: a row lit under the finger (menus, lists), like an iOS list row.
  pressed: 'rgba(18,18,16,0.06)',
  // 1.3: the «Pro» mark in the header once Pro is on — warm paper with a gold hairline.
  proBgA: '#f4ead3',
  proBgB: '#fbf6ea',
  proLine: 'rgba(170,132,58,0.38)',
  proInk: '#7d5f26',
};

export type Palette = { [K in keyof typeof LIGHT]: string };

export const DARK: Palette = {
  bg: '#131311',
  card: '#1f1f1c',
  ink: '#f2f0e9',
  muted: '#a19e94',
  line: '#2f2e2a',
  soft: '#282824',
  danger: '#ff6f61',
  faint: '#6e6b63',
  chevron: '#6e6b63',
  grabber: '#4a4842',
  dashed: '#57554e',
  placeholder: '#77746b',
  toast: '#34332e',
  viewer: '#0b0b0b',
  backdrop: 'rgba(0,0,0,0.55)',
  checkInk: '#181818',
  checkDone: '#151513',
  dot: '#2b2b27',
  glass: 'rgba(40,40,36,0.86)',
  menuGlass: 'rgba(28,28,26,0.94)',
  menuSep: 'rgba(120,120,128,0.36)',
  ctxDim: 'rgba(0,0,0,0.42)',
  fill: 'rgba(118,118,128,0.24)',
  warnBg: '#3b311c',
  warnText: '#f1d896',
  switchOn: '#8f8c83',
  switchOff: '#3d3c37',
  tourDim: 'rgba(0,0,0,0.72)',
  heroA: '#2b2619',
  heroB: '#1f1c15',
  badge: '#3a3527',
  pressed: 'rgba(242,240,233,0.08)',
  proBgA: '#2e2717',
  proBgB: '#221e14',
  proLine: 'rgba(240,207,134,0.3)',
  proInk: '#f0cf86',
};

export const PALETTE = { light: LIGHT as Palette, dark: DARK };
export type ColorKey = keyof Palette;
