// Masonry board layout — function cardLayout() from the prototype, plus fold awareness
// for iPhone Duo. Pure and tested (tests/layout.test.ts).
import { CARD_RATIOS } from './constants';
import type { CardSize } from './types';

export interface CardBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A horizontal span of the board that cards may use. Normally one; two when a vertical fold splits the screen. */
export interface Zone {
  x: number;
  width: number;
}

/** const columns = width>=860 ? 4 : width>=600 ? 3 : 2 */
export function columnsFor(width: number) {
  return width >= 860 ? 4 : width >= 600 ? 3 : 2;
}

/**
 * Columns on iPad / iPhone Duo (instead of the prototype's 2-3-4 steps, which were made for
 * a 940 pt column): about one column per 230 pt, 2…6. iPhone Duo in landscape always gets an
 * even number (Apple: "prefer an even number of columns" so the fold falls between them).
 */
export function boardColumns(width: number, duoLandscape = false) {
  if (duoLandscape) return width >= 700 ? 4 : 2;
  return Math.max(2, Math.min(6, Math.round(width / 230)));
}

/**
 * Board zones. Without a fold: the whole width. With a vertical fold (book posture)
 * the cards are split so no card lies on the fold: the fold's span becomes a gap.
 */
export function boardZones(width: number, fold?: { x: number; width: number } | null, gap = 12): Zone[] {
  if (!fold || fold.width <= 0 || fold.x <= 0 || fold.x + fold.width >= width) return [{ x: 0, width }];
  // Keep at least half a gap of air on each side of the fold.
  const leftEnd = fold.x - gap / 2;
  const rightStart = fold.x + fold.width + gap / 2;
  const zones: Zone[] = [];
  if (leftEnd > 120) zones.push({ x: 0, width: leftEnd });
  if (width - rightStart > 120) zones.push({ x: rightStart, width: width - rightStart });
  return zones.length ? zones : [{ x: 0, width }];
}

export function cardLayout(items: { id: string; size: CardSize }[], width: number, gap = 12, zones: Zone[] = [{ x: 0, width }], columns?: number): CardBox[] {
  type Col = { x: number; w: number; zone: number; h: number };
  const cols: Col[] = [];
  zones.forEach((z, zi) => {
    // Inside a fold zone use 2 columns per half (as on a phone); otherwise the usual rule.
    const n = zones.length > 1 ? (z.width >= 300 ? 2 : 1) : columns ?? columnsFor(z.width);
    const cw = (z.width - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) cols.push({ x: z.x + i * (cw + gap), w: cw, zone: zi, h: 0 });
  });
  return items.map((it) => {
    if (it.size === 3) {
      // Wide card: spans its whole zone; pick the zone whose tallest column is lowest.
      let best = 0;
      let bestY = Infinity;
      zones.forEach((_, zi) => {
        const y = Math.max(...cols.filter((c) => c.zone === zi).map((c) => c.h));
        if (y < bestY) {
          bestY = y;
          best = zi;
        }
      });
      const z = zones[best];
      const h = Math.round(z.width * CARD_RATIOS[3]);
      for (const c of cols) if (c.zone === best) c.h = bestY + h + gap;
      return { id: it.id, x: z.x, y: bestY, w: z.width, h };
    }
    let ci = 0;
    for (let i = 1; i < cols.length; i++) if (cols[i].h < cols[ci].h) ci = i;
    const c = cols[ci];
    const h = Math.round(c.w * CARD_RATIOS[it.size]);
    const box = { id: it.id, x: c.x, y: c.h, w: c.w, h };
    c.h += h + gap;
    return box;
  });
}

export function boardHeight(boxes: CardBox[]) {
  return boxes.reduce((m, b) => Math.max(m, b.y + b.h), 0);
}

/** Cards that intersect [top, bottom] (plus a margin). Used to render only what is near the screen. */
export function visibleIds(boxes: CardBox[], top: number, bottom: number, margin = 600): Set<string> {
  const a = top - margin;
  const z = bottom + margin;
  return new Set(boxes.filter((b) => b.y + b.h >= a && b.y <= z).map((b) => b.id));
}

/** Which card is under a point (board coordinates), ignoring `exceptId`; only the middle 60% counts, as in the prototype. */
export function hitCard(boxes: CardBox[], x: number, y: number, exceptId?: string): CardBox | null {
  for (const b of boxes) {
    if (b.id === exceptId) continue;
    if (x >= b.x && x <= b.x + b.w && y > b.y + b.h * 0.2 && y < b.y + b.h * 0.8) return b;
  }
  return null;
}

// ── iPhone Duo side bar ─────────────────────────────────────────────────
// On iPhone Duo, Apple moves an app's bars into one vertical bar along the side of the screen.
// Snapdo does the same: ☰, Share and Period at the top («Изм.» stays in the header); quick add (text, photos, camera) and the
// big «+» at the bottom, under the thumb. When the screen is too short, the least needed buttons
// go first (Period, then Share back into the header); below that the side bar is not used.

export const SIDEBAR = { width: 56, button: 44, gap: 4, pad: 6, plus: 56, groupGap: 16, margin: 8, toBoard: 12 } as const;

export type SideTop = 'menu' | 'share' | 'period';
export type SideQuick = 'text' | 'photos' | 'camera';

export interface SidePlan {
  top: SideTop[];
  quick: SideQuick[];
}

const groupHeight = (n: number) => (n ? n * SIDEBAR.button + (n - 1) * SIDEBAR.gap + 2 * SIDEBAR.pad : 0);

/** Height the side bar needs for a plan. */
export function sideBarHeight(plan: SidePlan) {
  return groupHeight(plan.top.length) + SIDEBAR.groupGap + groupHeight(plan.quick.length) + SIDEBAR.margin + SIDEBAR.plus;
}

/** What fits in `avail` points of height (null = too short: keep the header buttons and the floating «+»). */
export function sideBarPlan(avail: number): SidePlan | null {
  const quick: SideQuick[] = ['text', 'photos', 'camera'];
  const tries: SideTop[][] = [['menu', 'share', 'period'], ['menu', 'share'], ['menu']];
  for (const top of tries) {
    const plan = { top, quick };
    if (sideBarHeight(plan) <= avail) return plan;
  }
  return null;
}

// Apple HIG «Designing for iPhone Duo» → Vertical controls: the strip along the trailing edge holds,
// top to bottom, the camera (Dynamic Island), the status bar, and then the app's own toolbar and
// tab bar. So when that strip is there and wide enough, the side bar goes into it, under the
// status bar; it is not a second column next to the strip (1.0.0 did that: Junaid, 2.12.2026).
export const DUO_STRIP = {
  /** The strip must hold the 56 pt bar with a little air. */
  minWidth: SIDEBAR.width + 12,
  /** Vertical status bar under the camera (time, Wi-Fi, battery), measured from a 1.0.0 screenshot. */
  statusHeight: 100,
  gap: 8,
  /** Camera region unknown (web stand, older iOS): camera + status bar ≈ 168 pt. */
  fallbackTop: 168,
} as const;

/** Is there a system strip on the right that the side bar can live in? */
export function sideBarInStrip(insetRight: number) {
  return insetRight >= DUO_STRIP.minWidth;
}

/** Distance of the side bar from the right screen edge: centred in the strip, or clear of the safe area. */
export function sideBarRight(insetRight: number) {
  return sideBarInStrip(insetRight) ? (insetRight - SIDEBAR.width) / 2 : Math.max(0, insetRight) + SIDEBAR.margin;
}

/** Top of the side bar inside the strip: under the camera region and the status bar. */
export function sideBarStripTop(cameraBottom: number | null) {
  return cameraBottom != null && cameraBottom > 0 ? Math.max(DUO_STRIP.fallbackTop, cameraBottom + DUO_STRIP.statusHeight + DUO_STRIP.gap) : DUO_STRIP.fallbackTop;
}

// ── List view (1.2 step 4, table №3) ────────────────────────────────────
// A compact list: one row per task, a small picture on the left. Rows are laid out like cards
// (absolute boxes), so scrolling only renders what is near the screen, long press and the tour
// work the same way.
export const ROW = { height: 72, gap: 8 } as const;

export function listBoxes(items: readonly { id: string }[], width: number): CardBox[] {
  return items.map((t, i) => ({ id: t.id, x: 0, y: i * (ROW.height + ROW.gap), w: width, h: ROW.height }));
}

// ── Swipe actions (1.2, like Notes) ───────────────────────────────────────
// Separate round buttons with a caption under each, on the board's background:
// right → «Выполнить» (on «Выполненные»: «Вернуть»); left (list view) → «Поделиться», «Список», «Удалить».

export const SWIPE = { pill: 62, gap: 10, pad: 12, pillH: 40, caption: 18 } as const;
export type SwipeEnd = 'full' | 'lead' | 'trail' | 'close';

/** How far the card moves to show the buttons, and past where the right swipe runs on its own. */
export function swipeSizes(width: number, height: number, trailing: boolean) {
  const lead = SWIPE.pad + SWIPE.pill + SWIPE.gap;
  const trail = trailing ? SWIPE.pad + 3 * SWIPE.pill + 3 * SWIPE.gap : 0;
  const full = Math.max(lead + 56, Math.round(width * 0.55));
  const pillH = Math.max(28, Math.min(SWIPE.pillH, height - SWIPE.caption - 16));
  return { lead, trail, full, pillH };
}

/** Where the card goes when the finger lifts (x = how far it was moved, vx = speed). */
export function swipeEnd(x: number, vx: number, s: { lead: number; trail: number; full: number }): SwipeEnd {
  if (x > 0) {
    if (x >= s.full || (vx > 1.2 && x >= s.lead)) return 'full';
    return x >= s.lead * 0.5 || (vx > 0.5 && x >= 24) ? 'lead' : 'close';
  }
  if (x < 0 && s.trail) return -x >= s.trail * 0.45 || (vx < -1.2 && -x >= 24) ? 'trail' : 'close';
  return 'close';
}

/** Past the buttons the card still gives, less and less, like iOS (no hard stop). */
export function swipeRubber(v: number, min: number, max: number) {
  const give = (d: number) => (1 - 1 / ((d * 0.55) / 120 + 1)) * 120;
  if (v < min) return min - give(min - v);
  if (v > max) return max + give(v - max);
  return v;
}

/** How long the card takes to slide away after «Выполнить»: as fast as the finger was, 120–240 ms. */
export function slideOutMs(x: number, width: number, vx: number) {
  return Math.round(Math.min(240, Math.max(120, (width - x) / Math.max(vx, 0.8))));
}

/** Caption size under a button: 12 pt, smaller for a long word, so it never runs into the next one. */
export function captionSize(text: string, maxWidth: number) {
  return Math.max(9, Math.min(12, Math.floor((maxWidth / Math.max(captionEm(text), 1)) * 10) / 10));
}

/** Rough width of a caption in em (Inter / SF): CJK 1, capitals 0.68, the rest 0.56. */
export function captionEm(text: string) {
  let em = 0;
  for (const ch of text) em += /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(ch) ? 1 : /[A-ZÀ-Ý]/.test(ch) ? 0.68 : 0.56;
  return em;
}

// ── Bottom sheet and the keyboard (1.3) ──────────────────────────────────────────────────────────
// The sheet stays down to the screen's edge; the keyboard lies over its lower part (as in Apple's
// apps), so the rounded corners of the iOS 26 keyboard show the sheet, not the dimmed board.

/** How far the keyboard covers the window from the bottom (0 when hidden, or floating above it). */
export function keyboardCover(windowHeight: number, keyboardTop: number) {
  return Math.max(0, Math.round(windowHeight - keyboardTop));
}

/** Space under the sheet's content: the home bar's room only when nothing covers it. */
export function sheetPadBottom(o: { card: boolean; keyboard: number; homeBar: number }) {
  return 26 + (o.card || o.keyboard > 0 ? 0 : o.homeBar);
}
