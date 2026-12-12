import { test, done, assert } from './_t';
import { cardLayout, columnsFor, boardZones, boardHeight, visibleIds, hitCard, boardColumns, sideBarPlan, sideBarHeight, sideBarRight, sideBarInStrip, sideBarStripTop, SIDEBAR, DUO_STRIP, listBoxes, swipeSizes, swipeEnd, captionSize, captionEm, swipeRubber, slideOutMs, SWIPE, ROW, keyboardCover, sheetPadBottom } from '../src/model/layout';
import { LANGS } from '../src/i18n/langs';
import { CHECK_MOTION as M, COMPLETE_DELAY, LEAVE } from '../src/model/checkMotion';
import { t } from '../src/i18n';
import type { CardSize } from '../src/model/types';

const items = (sizes: number[]) => sizes.map((s, i) => ({ id: 'c' + i, size: s as CardSize }));

test('columns by width (prototype breakpoints)', () => {
  assert.equal(columnsFor(353), 2);
  assert.equal(columnsFor(600), 3);
  assert.equal(columnsFor(860), 4);
});
test('phone: two columns, masonry into the shortest column', () => {
  const boxes = cardLayout(items([1, 0, 2, 1]), 353);
  const col = (353 - 12) / 2;
  assert.equal(boxes[0].x, 0);
  assert.equal(boxes[1].x, col + 12);
  assert.equal(boxes[0].h, Math.round(col * 1.12));
  assert.equal(boxes[1].h, Math.round(col * 0.78));
  // third goes under the shorter (second) column
  assert.equal(boxes[2].x, col + 12);
  assert.equal(boxes[2].y, boxes[1].h + 12);
});
test('wide card spans the width under everything', () => {
  const boxes = cardLayout(items([1, 3, 0]), 353);
  assert.equal(boxes[1].x, 0);
  assert.equal(boxes[1].w, 353);
  assert.equal(boxes[1].y, boxes[0].h + 12);
  assert.equal(boxes[2].y, boxes[1].y + boxes[1].h + 12);
});
test('no overlaps on a big board', () => {
  const sizes = Array.from({ length: 60 }, (_, i) => (i * 7) % 4);
  for (const w of [353, 734, 900]) {
    const b = cardLayout(items(sizes), w);
    for (let i = 0; i < b.length; i++)
      for (let j = i + 1; j < b.length; j++) {
        const p = b[i], q = b[j];
        const overlap = p.x < q.x + q.w - 0.01 && q.x < p.x + p.w - 0.01 && p.y < q.y + q.h - 0.01 && q.y < p.y + p.h - 0.01;
        assert.ok(!overlap, `overlap ${p.id} ${q.id} at width ${w}`);
      }
    assert.ok(b.every((x) => x.x >= 0 && x.x + x.w <= w + 0.01));
  }
});
test('vertical fold: cards never touch the fold', () => {
  const width = 911, fold = { x: 435.5, width: 40 };
  const zones = boardZones(width, fold);
  assert.equal(zones.length, 2);
  const b = cardLayout(items(Array.from({ length: 30 }, (_, i) => (i * 5) % 4)), width, 12, zones);
  for (const x of b) assert.ok(x.x + x.w <= fold.x || x.x >= fold.x + fold.width, `card ${x.id} on the fold`);
  // both halves are used
  assert.ok(b.some((x) => x.x < fold.x) && b.some((x) => x.x > fold.x));
});
test('fold outside the board is ignored', () => {
  assert.equal(boardZones(353, { x: 400, width: 40 }).length, 1);
  assert.equal(boardZones(353, null).length, 1);
});
test('visible window and hit testing', () => {
  const b = cardLayout(items(Array.from({ length: 40 }, () => 1)), 353);
  const h = boardHeight(b);
  assert.ok(h > 3000);
  const vis = visibleIds(b, 0, 800, 0);
  assert.ok(vis.has('c0') && !vis.has('c39'));
  const hit = hitCard(b, b[2].x + 10, b[2].y + b[2].h / 2);
  assert.equal(hit?.id, 'c2');
  assert.equal(hitCard(b, b[2].x + 10, b[2].y + 2), null); // top 20% doesn't count
});
test('explicit column count (landscape phone uses 4)', () => {
  const b = cardLayout(items([1, 1, 1, 1, 1]), 734, 12, undefined, 4);
  assert.equal(new Set(b.map((x) => x.x)).size, 4);
  assert.equal(b[4].y, b[0].h + 12);
});
test('iPad / Duo columns: about 230 pt each, even on Duo landscape', () => {
  assert.equal(boardColumns(786), 3);   // iPad 11" portrait
  assert.equal(boardColumns(984), 4);   // iPad 13" portrait
  assert.equal(boardColumns(1146), 5);  // iPad 11" landscape
  assert.equal(boardColumns(1328), 6);  // iPad 13" landscape
  assert.equal(boardColumns(362), 2);   // Duo outer
  assert.equal(boardColumns(629), 3);   // Duo inner portrait
  assert.equal(boardColumns(827, true), 4); // Duo inner landscape
});
test('Duo side bar: everything on a tall screen, fewer buttons on a short one, never in the camera strip', () => {
  // Duo inner portrait (951 high) and outer portrait (678): all buttons.
  assert.deepEqual(sideBarPlan(951 - 49 - 44), { top: ['menu', 'share', 'period'], quick: ['text', 'photos', 'camera'] });
  assert.deepEqual(sideBarPlan(678 - 25 - 44)?.top, ['menu', 'share', 'period']);
  // Duo outer landscape: 466 high with an 84 pt camera strip on top → Period goes first.
  const outerL = 466 - (25 + 84) - 29;
  const plan = sideBarPlan(outerL);
  assert.ok(plan, 'outer landscape still gets the side bar');
  assert.ok(sideBarHeight(plan!) <= outerL);
  assert.ok(!plan!.top.includes('period'));
  assert.deepEqual(plan!.quick, ['text', 'photos', 'camera']);
  // Absurdly short → no side bar (header buttons + floating «+» instead).
  assert.equal(sideBarPlan(200), null);
  // 1.2 (Junaid, Duo): the 84 pt system strip holds the bar, centred, under the status bar —
  // not a second column next to the strip.
  assert.ok(sideBarInStrip(84));
  assert.equal(sideBarRight(84), 14);
  assert.equal(sideBarRight(84) * 2 + SIDEBAR.width, 84, 'centred in the strip');
  // No strip (iPad, inner display in portrait, outer display in landscape): 8 pt from the edge.
  assert.ok(!sideBarInStrip(0) && !sideBarInStrip(20));
  assert.equal(sideBarRight(0), 8);
  // Under the camera and the status bar.
  assert.equal(sideBarStripTop(null), DUO_STRIP.fallbackTop);
  assert.equal(sideBarStripTop(60), 168);
  assert.equal(sideBarStripTop(130), 238, 'a Live Activity grows the island: the bar moves down');
  // Everything still fits on the outer display (678 tall, bottom inset 34) under the status bar.
  const outerUnder = 678 - DUO_STRIP.fallbackTop - (34 + 8);
  assert.deepEqual(sideBarPlan(outerUnder)!.top, ['menu', 'share', 'period']);
  // Inner display in landscape (669 tall): also the full bar.
  assert.deepEqual(sideBarPlan(669 - DUO_STRIP.fallbackTop - 42)!.top, ['menu', 'share', 'period']);
});
test('1.2 list view: one row per task, fixed height, board height fits them all', () => {
  const rows = listBoxes([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 353);
  assert.deepEqual(rows.map((r) => [r.id, r.y, r.w, r.h]), [['a', 0, 353, ROW.height], ['b', ROW.height + ROW.gap, 353, ROW.height], ['c', 2 * (ROW.height + ROW.gap), 353, ROW.height]]);
  assert.equal(boardHeight(rows), 3 * ROW.height + 2 * ROW.gap);
  // 2000 rows: only those near the screen are drawn.
  const many = listBoxes(Array.from({ length: 2000 }, (_, i) => ({ id: String(i) })), 353);
  const vis = visibleIds(many, 0 - 400, 852 + 400);
  assert.ok(vis.size > 10 && vis.size < 30, `${vis.size} rows drawn`);
});
test('1.2 swipe like Notes: how far the card moves, when it opens, when it runs', () => {
  const row = swipeSizes(353, 72, true);
  assert.equal(row.lead, 84, 'one button on the left');
  assert.equal(row.trail, 228, 'three buttons on the right');
  assert.equal(row.full, 194, 'past half the row the right swipe completes on its own');
  assert.equal(row.pillH, 38, 'the button and its caption fit in a 72 pt row');
  const card = swipeSizes(165, 150, false);
  assert.equal(card.trail, 0, 'grid: no buttons on the left swipe');
  assert.equal(card.full, 140);
  assert.equal(swipeEnd(30, 0, row), 'close', 'a short swipe springs back');
  assert.equal(swipeEnd(30, 0.8, row), 'lead', 'a short quick flick opens the button');
  assert.equal(swipeEnd(70, 0, row), 'lead', 'far enough: «Выполнить» stays open to tap');
  assert.equal(swipeEnd(200, 0, row), 'full', 'all the way: done');
  assert.equal(swipeEnd(90, 1.5, row), 'full', 'a quick flick past the button: done');
  assert.equal(swipeEnd(-60, 0, row), 'close');
  assert.equal(swipeEnd(-120, 0, row), 'trail', 'left: the three buttons stay open');
  assert.equal(swipeEnd(-120, 0, card), 'close', 'grid: nothing on the left');
  assert.equal(swipeRubber(-100, -228, 353), -100, 'inside: follows the finger');
  assert.ok(swipeRubber(-288, -228, 353) > -260 && swipeRubber(-288, -228, 353) < -240, 'past the buttons: gives less and less');
  assert.ok(swipeRubber(-60, 0, 353) > -30, 'grid, left: only a hint of give');
  assert.ok(swipeRubber(-400, -228, 353) > swipeRubber(-600, -228, 353), 'never a hard stop');
  assert.equal(slideOutMs(200, 353, 2), 120, 'a quick swipe: away fast');
  assert.equal(slideOutMs(200, 353, 0.1), 191, 'a slow one: a calm slide');
});

test('1.2 swipe captions fit under their buttons in every language', () => {
  const room = SWIPE.pill + SWIPE.gap;
  for (const lang of LANGS) {
    for (const key of ['ctxComplete', 'ctxRestore', 'ctxShare', 'list', 'ctxDelete'] as const) {
      const text = t(key, undefined, lang);
      const width = key === 'ctxComplete' || key === 'ctxRestore' ? SWIPE.pad + room : room;
      const size = captionSize(text, width);
      assert.ok(captionEm(text) * size <= width, `${lang} ${key} «${text}» at ${size} pt is wider than ${width}`);
    }
  }
  assert.equal(captionSize('Share', 72), 12);
  assert.ok(captionSize('Wiederherstellen', 84) < 12);
});
test('1.2 tap on the circle: everything is seen before the card leaves', () => {
  assert.ok(M.drawDelay + M.drawMs < M.leaveDelay, 'the tick is drawn before the card starts to go');
  assert.ok(M.wave2Delay + M.waveMs <= M.leaveDelay, 'the rings have faded before the card goes');
  assert.ok(COMPLETE_DELAY > M.leaveDelay + M.leaveMs, 'the board takes the card off only after it is gone');
  assert.ok(COMPLETE_DELAY < 1300, 'and not much later: the board does not feel slow');
  assert.equal(LEAVE.opacity[LEAVE.opacity.length - 1], 1, 'starts fully visible');
  assert.ok(LEAVE.translateY[1] < 0 && LEAVE.translateY[0] > 0, 'lifts a little, then goes down');
  assert.ok(M.sink < 1 && M.pop > 1);
});
test('1.3: the sheet stays down under the keyboard — cover height, and no home-bar room while covered', () => {
  assert.equal(keyboardCover(852, 852), 0, 'hidden');
  assert.equal(keyboardCover(852, 852 - 336), 336, 'docked keyboard');
  assert.equal(keyboardCover(852, 900), 0, 'off the screen (hardware keyboard)');
  assert.equal(keyboardCover(852, 515.6), 336);
  assert.equal(sheetPadBottom({ card: false, keyboard: 0, homeBar: 34 }), 60, 'bottom sheet: room for the home bar');
  assert.equal(sheetPadBottom({ card: false, keyboard: 336, homeBar: 34 }), 26, 'keyboard covers the home bar');
  assert.equal(sheetPadBottom({ card: true, keyboard: 0, homeBar: 34 }), 26, 'a card never sits on the home bar');
});
done('layout');
