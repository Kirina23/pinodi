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
export function tipPlacement(
  hole: Rect,
  tip: { width: number; height: number },
  screen: { width: number; height: number },
  insets: { top: number; bottom: number; left?: number; right?: number },
  gap = 14,
  fold?: Rect | null,
) {
  const topMin = insets.top + 12;
  const bottomMax = screen.height - insets.bottom - 12;
  // 1.3 (iPhone Duo): keep clear of a system strip on either side, too.
  const xMin = (insets.left ?? 0) + 16;
  const xMax = screen.width - (insets.right ?? 0) - 16;
  const clampX = (x: number) => Math.min(Math.max(xMin, x), Math.max(xMin, xMax - tip.width));
  const clampY = (y: number) => Math.min(Math.max(topMin, y), Math.max(topMin, bottomMax - tip.height));
  const cx = hole.x + hole.width / 2;
  // 1.3 (Apple: keep custom interactive elements off the hinge): a tip that would lie across the
  // fold moves to one side of it — the target's side when there is room, else the other.
  const crossesY = (y: number) => !!fold && fold.width > fold.height && y < fold.y + fold.height && y + tip.height > fold.y;
  const crossesX = (x: number) => !!fold && fold.height > fold.width && x < fold.x + fold.width && x + tip.width > fold.x;
  const sideX = (x: number) => {
    if (!fold || !crossesX(x)) return x;
    const leftX = fold.x - 8 - tip.width;
    const rightX = fold.x + fold.width + 8;
    const preferLeft = cx < fold.x + fold.width / 2;
    const fitsLeft = leftX >= xMin;
    const fitsRight = rightX + tip.width <= xMax;
    if (preferLeft ? fitsLeft : !fitsRight) return fitsLeft ? leftX : x;
    return fitsRight ? rightX : x;
  };
  const under = hole.y + hole.height + gap;
  const belowY = crossesY(under) && fold ? fold.y + fold.height + 8 : under;
  if (belowY + tip.height <= bottomMax) return { x: sideX(clampX(cx - tip.width / 2)), y: belowY, side: 'below' as const };
  const over = hole.y - gap - tip.height;
  const aboveY = crossesY(over) && fold ? fold.y - 8 - tip.height : over;
  if (aboveY >= topMin) return { x: sideX(clampX(cx - tip.width / 2)), y: aboveY, side: 'above' as const };
  const midY = clampY(hole.y + hole.height / 2 - tip.height / 2);
  const right = hole.x + hole.width + gap;
  if (right + tip.width <= xMax && !crossesX(right)) return { x: right, y: midY, side: 'right' as const };
  const left = hole.x - gap - tip.width;
  if (left >= xMin && !crossesX(left)) return { x: left, y: midY, side: 'left' as const };
  return { x: sideX(clampX(cx - tip.width / 2)), y: clampY(under), side: 'over' as const };
}

/** «Open to camera»: open it when Pinodi starts, or comes back after at least this long away. */
export const OPEN_CAMERA_AFTER_MS = 10 * 60 * 1000;
