// The views the tour points at register here (Main: «+», the first card and its circle, «Edit»).
// The tour measures them on the screen when its step comes.
import type { Rect, TourTarget } from '../model/tour';

/** What a mounted native view offers (RN 0.88: a ReactNativeElement). */
type Measurable = { measureInWindow(cb: (x: number, y: number, width: number, height: number) => void): void };

const targets = new Map<TourTarget, Measurable>();
const refs = new Map<TourTarget, (v: Measurable | null) => void>();

/** A stable ref callback for a target (stable, so React doesn't detach and re-attach it every render). */
export function tourRef(id: TourTarget) {
  let r = refs.get(id);
  if (!r) {
    r = (v: Measurable | null) => {
      if (v) targets.set(id, v);
      else targets.delete(id);
    };
    refs.set(id, r);
  }
  return r;
}

/** The target's place on the screen, or null when it isn't there (no cards, layout mode…). */
export function measureTarget(id: TourTarget): Promise<Rect | null> {
  const v = targets.get(id);
  if (!v) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      v.measureInWindow((x, y, width, height) => resolve(width > 0 && height > 0 ? { x, y, width, height } : null));
    } catch {
      resolve(null);
    }
  });
}
