// The first-launch tour (1.2, table №18, jer_uin): four short steps over the real screen —
// «+», a card's circle, a card, «Edit». It never disappears by itself: «Next» and ✕ only.
import type { AppData } from './types';

export type TourTarget = 'add' | 'check' | 'card' | 'edit';
export const TOUR_STEPS: readonly TourTarget[] = ['add', 'check', 'card', 'edit'];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** First launch only: not finished yet and no task of the person's own (examples don't count),
 *  so people updating from 1.0 with their own tasks are not shown a tour they don't need. */
export function shouldShowTour(data: AppData) {
  return !data.settings.tourDone && !data.tasks.some((x) => !x.demo);
}

/** The lit area around a target: a little air around it; round for the round buttons. */
export function holeFor(target: TourTarget, r: Rect): Rect & { radius: number } {
  const pad = target === 'card' ? 6 : 8;
  const x = r.x - pad;
  const y = r.y - pad;
  const width = r.width + pad * 2;
  const height = r.height + pad * 2;
  const round = target === 'add' || target === 'check';
  return { x, y, width, height, radius: round ? Math.max(width, height) / 2 : target === 'edit' ? height / 2 : 26 };
}

/** Where the tip goes: under the lit area if it fits, otherwise above, otherwise beside it (short
 *  landscape screens), and only as a last resort over it. Never off the screen. */
export function tipPlacement(hole: Rect, tip: { width: number; height: number }, screen: { width: number; height: number }, insets: { top: number; bottom: number }, gap = 14) {
  const topMin = insets.top + 12;
  const bottomMax = screen.height - insets.bottom - 12;
  const clampX = (x: number) => Math.min(Math.max(16, x), Math.max(16, screen.width - tip.width - 16));
  const clampY = (y: number) => Math.min(Math.max(topMin, y), Math.max(topMin, bottomMax - tip.height));
  const cx = hole.x + hole.width / 2;
  const under = hole.y + hole.height + gap;
  if (under + tip.height <= bottomMax) return { x: clampX(cx - tip.width / 2), y: under, side: 'below' as const };
  const over = hole.y - gap - tip.height;
  if (over >= topMin) return { x: clampX(cx - tip.width / 2), y: over, side: 'above' as const };
  const midY = clampY(hole.y + hole.height / 2 - tip.height / 2);
  const right = hole.x + hole.width + gap;
  if (right + tip.width <= screen.width - 16) return { x: right, y: midY, side: 'right' as const };
  const left = hole.x - gap - tip.width;
  if (left >= 16) return { x: left, y: midY, side: 'left' as const };
  return { x: clampX(cx - tip.width / 2), y: clampY(under), side: 'over' as const };
}

/** «Open to camera»: open it when Pinodi starts, or comes back after at least this long away. */
export const OPEN_CAMERA_AFTER_MS = 10 * 60 * 1000;
