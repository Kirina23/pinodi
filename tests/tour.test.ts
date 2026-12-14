import { test, done, assert } from './_t';
import { TOUR_STEPS, holeFor, shouldShowTour, tipPlacement, OPEN_CAMERA_AFTER_MS } from '../src/model/tour';
import { seedData } from '../src/model/seed';
import type { AppData } from '../src/model/types';
import { normaliseData } from '../src/model/logic';

const fresh = (): AppData => seedData(new Date(2026, 11, 2, 12), 'en');

test('1.2: the tour shows on first launch only', () => {
  const d = fresh();
  assert.ok(d.tasks.length > 0 && d.tasks.every((x) => x.demo), 'first launch: only examples');
  assert.ok(shouldShowTour(d), 'first launch → tour');
  assert.ok(!shouldShowTour({ ...d, settings: { ...d.settings, tourDone: true } }), 'closed once → never again');
  const own = { ...d, tasks: [...d.tasks, { ...d.tasks[0], id: 'mine', demo: undefined }] };
  assert.ok(!shouldShowTour(own), 'an update from 1.0 with own tasks → no tour');
  assert.ok(shouldShowTour({ ...d, tasks: [] }), 'examples removed, nothing own → still the first launch');
});

test('1.2: four steps in order: +, circle, card, Edit', () => {
  assert.deepEqual([...TOUR_STEPS], ['add', 'check', 'card', 'edit']);
});

test('1.2: lit area: air around it, round for round buttons', () => {
  const plus = holeFor('add', { x: 300, y: 700, width: 64, height: 64 });
  assert.deepEqual({ x: plus.x, y: plus.y, w: plus.width, h: plus.height, r: plus.radius }, { x: 292, y: 692, w: 80, h: 80, r: 40 });
  const card = holeFor('card', { x: 20, y: 150, width: 170, height: 220 });
  assert.equal(card.radius, 26);
  const edit = holeFor('edit', { x: 20, y: 60, width: 70, height: 44 });
  assert.equal(edit.radius, edit.height / 2, 'pill');
});

test('1.2: the tip goes under the lit area, or above when there is no room, never off screen', () => {
  const screen = { width: 393, height: 852 };
  const ins = { top: 59, bottom: 34 };
  const tip = { width: 340, height: 180 };
  // The «Edit» pill at the top: the tip is under it.
  const top = tipPlacement({ x: 12, y: 52, width: 86, height: 60 }, tip, screen, ins);
  assert.ok(top.side === 'below' && top.y === 52 + 60 + 14);
  assert.ok(top.x >= 16 && top.x + tip.width <= screen.width - 16, 'inside the screen');
  // The «+» at the bottom right: above it, and the tip stays inside the screen.
  const plus = tipPlacement({ x: 293, y: 742, width: 80, height: 80 }, tip, screen, ins);
  assert.ok(plus.side === 'above' && plus.y + tip.height <= 742 - 14 + 0.01);
  assert.ok(plus.x + tip.width <= screen.width - 16 && plus.x >= 16);
  // A tall card in the middle with no room either side: the tip stays below the status bar.
  const tall = tipPlacement({ x: 20, y: 100, width: 350, height: 700 }, tip, screen, ins);
  assert.ok(tall.y >= ins.top + 12);
  // iPhone in landscape (852 × 393): a card's circle has no room above or below → the tip goes beside it.
  const land = { width: 852, height: 393 };
  const circle = { x: 182, y: 137, width: 46, height: 46 };
  const side = tipPlacement(circle, { width: 340, height: 186 }, land, { top: 0, bottom: 21 });
  assert.equal(side.side, 'right');
  assert.ok(side.x >= circle.x + circle.width && side.x + 340 <= land.width - 16, 'beside, not over it');
  assert.ok(side.y >= 12 && side.y + 186 <= land.height - 21 - 12, 'inside the screen');
  // A card at the right edge: the tip goes to its left.
  const leftSide = tipPlacement({ x: 600, y: 120, width: 200, height: 220 }, { width: 340, height: 186 }, land, { top: 0, bottom: 21 });
  assert.equal(leftSide.side, 'left');
  // iPhone Duo outer display (466 wide): the tip fits.
  const duo = tipPlacement({ x: 384, y: 580, width: 80, height: 80 }, tip, { width: 466, height: 678 }, { top: 0, bottom: 34 });
  assert.ok(duo.x >= 16 && duo.x + tip.width <= 466 - 16);
});

test('1.2: «Open to camera» after 10 minutes away', () => {
  assert.equal(OPEN_CAMERA_AFTER_MS, 600000);
});
test('1.2: «tour seen» and «open to camera» survive saving and loading', () => {
  const d = fresh();
  const back = normaliseData(JSON.parse(JSON.stringify({ ...d, settings: { ...d.settings, tourDone: true, openCamera: true } })))!;
  assert.equal(back.settings.tourDone, true);
  assert.equal(back.settings.openCamera, true);
  const off = normaliseData(JSON.parse(JSON.stringify({ ...d, settings: { ...d.settings, openCamera: false } })))!;
  assert.ok(!off.settings.openCamera && !off.settings.tourDone);
});
test('1.3 iPhone Duo: a tip never lies across the hinge and stays out of a side strip', () => {
  const tip = { width: 300, height: 120 };
  // Half folded like a laptop (inner display upright): hinge band at y 455–495.
  const laptop = { x: 0, y: 455, width: 669, height: 40 };
  const card = { x: 20, y: 300, width: 140, height: 140 };
  const p = tipPlacement(card, tip, { width: 669, height: 951 }, { top: 40, bottom: 24 }, 14, laptop);
  assert.ok(p.y >= laptop.y + laptop.height || p.y + tip.height <= laptop.y, `off the hinge: ${p.y}`);
  // Half folded like a book (inner display sideways): hinge band at x 455–495; target on the left.
  const book = { x: 455, y: 0, width: 40, height: 669 };
  const left = tipPlacement({ x: 380, y: 100, width: 60, height: 60 }, tip, { width: 951, height: 669 }, { top: 0, bottom: 20, right: 84 }, 14, book);
  assert.ok(left.x + tip.width <= book.x, `left of the hinge: ${left.x}`);
  const right = tipPlacement({ x: 520, y: 100, width: 60, height: 60 }, tip, { width: 951, height: 669 }, { top: 0, bottom: 20, right: 84 }, 14, book);
  assert.ok(right.x >= book.x + book.width, `right of the hinge: ${right.x}`);
  // Outer display: the strip on the right (84 pt) keeps the tip out.
  const plus = tipPlacement({ x: 396, y: 594, width: 56, height: 56 }, tip, { width: 466, height: 678 }, { top: 0, bottom: 20, right: 84 });
  assert.ok(plus.x + tip.width <= 466 - 84 - 16 + 0.5, `clear of the strip: ${plus.x}`);
  // Split View, app on the left: the strip is on the left.
  const leftStrip = tipPlacement({ x: 100, y: 200, width: 140, height: 140 }, tip, { width: 475, height: 669 }, { top: 0, bottom: 20, left: 84 });
  assert.ok(leftStrip.x >= 84 + 16, `clear of the left strip: ${leftStrip.x}`);
});
done('tour');
