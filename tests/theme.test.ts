import { test, done, assert } from './_t';
import { DARK, LIGHT, PALETTE } from '../src/theme/palette';
import { readFileSync } from 'fs';

// WCAG contrast of two #rrggbb colours.
const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('1.2 dark theme: every colour has a dark pair', () => {
  assert.deepEqual(Object.keys(DARK).sort(), Object.keys(LIGHT).sort());
  assert.equal(PALETTE.light.bg, '#f7f6f2', 'light mode unchanged');
});

test('1.2 dark theme: text is readable in both modes', () => {
  for (const [mode, p] of Object.entries(PALETTE)) {
    assert.ok(contrast(p.ink, p.bg) >= 12, `${mode}: ink on background ${contrast(p.ink, p.bg).toFixed(1)}`);
    assert.ok(contrast(p.ink, p.card) >= 12, `${mode}: ink on cards ${contrast(p.ink, p.card).toFixed(1)}`);
    assert.ok(contrast(p.muted, p.bg) >= 4.5, `${mode}: grey text on background ${contrast(p.muted, p.bg).toFixed(1)}`);
    assert.ok(contrast(p.muted, p.card) >= 4.5, `${mode}: grey text on cards ${contrast(p.muted, p.card).toFixed(1)}`);
    assert.ok(contrast(p.warnText, p.warnBg) >= 4.5, `${mode}: warning banner ${contrast(p.warnText, p.warnBg).toFixed(1)}`);
    // Primary buttons: background = ink, text = bg.
    assert.ok(contrast(p.bg, p.ink) >= 12, `${mode}: primary button text`);
    // Cards stand out a little from the background; lines are visible but quiet.
    assert.ok(contrast(p.card, p.bg) >= 1.03, `${mode}: cards vs background`);
    assert.ok(contrast(p.line, p.card) >= 1.1, `${mode}: lines`);
    assert.ok(contrast(p.ink, p.dot) >= 7, `${mode}: icons on the white/dark dots in «Edit»`);
    assert.ok(contrast('#f0cf86', p.badge) >= 4.5, `${mode}: gold badge text`);
    // 1.3: the «Pro» mark reads on both ends of its paper gradient.
    assert.ok(contrast(p.proInk, p.proBgA) >= 4.5 && contrast(p.proInk, p.proBgB) >= 4.5, `${mode}: Pro mark ${contrast(p.proInk, p.proBgA).toFixed(1)}`);
  }
  // The round check is a white button with dark ink in both modes.
  assert.equal(DARK.checkInk, LIGHT.checkInk);
});

test('1.2 dark theme: the iPhone follows its own setting', () => {
  const plist = readFileSync('ios/Snapdo/Info.plist', 'utf8');
  assert.ok(/<key>UIUserInterfaceStyle<\/key>\s*<string>Automatic<\/string>/.test(plist), 'Info.plist: Automatic');
  const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
  assert.equal(app.userInterfaceStyle, 'automatic');
  const splash = JSON.parse(readFileSync('ios/Snapdo/Images.xcassets/SplashScreenBackground.colorset/Contents.json', 'utf8'));
  assert.ok(splash.colors.some((c: { appearances?: { value: string }[] }) => c.appearances?.some((a) => a.value === 'dark')), 'launch screen has a dark background');
  // No screen forces the light status bar text colours any more.
  assert.ok(!readFileSync('App.tsx', 'utf8').includes('<StatusBar style="dark"'));
});
done('theme');
