// Web stand: the same full-screen zoom layer as on iPhone (ZoomLayer.ios.tsx), by hand — pinch on a
// touch screen or a trackpad (ctrl + wheel), drag (or wheel) to move the zoomed picture anywhere.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export const LAYER_MAX = 5;

interface Pose {
  s: number;
  tx: number;
  ty: number;
}

export function ZoomLayer({ width, height, children, onZoom, testID }: { width: number; height: number; children: ReactNode; onZoom?: (z: number) => void; testID?: string }) {
  const [pose, setPose] = useState<Pose>({ s: 1, tx: 0, ty: 0 });
  const poseRef = useRef(pose);
  const box = useRef<unknown>(null);
  const cfg = useRef({ width, height, onZoom });
  cfg.current = { width, height, onZoom };

  useEffect(() => {
    const el = box.current as HTMLElement | null;
    if (!el || !el.addEventListener) return;
    // The content scales around its centre; t keeps it covering the screen.
    const clamp = (s: number, tx: number, ty: number): Pose => {
      const z = Math.max(1, Math.min(LAYER_MAX, s));
      const mx = ((z - 1) * cfg.current.width) / 2;
      const my = ((z - 1) * cfg.current.height) / 2;
      return { s: z, tx: Math.max(-mx, Math.min(mx, tx)), ty: Math.max(-my, Math.min(my, ty)) };
    };
    const apply = (p: Pose) => {
      poseRef.current = p;
      setPose(p);
      cfg.current.onZoom?.(p.s);
    };
    const local = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      return { fx: cx - r.left, fy: cy - r.top };
    };
    const zoomAt = (s2: number, fx: number, fy: number, base = poseRef.current) => {
      const cx = cfg.current.width / 2;
      const cy = cfg.current.height / 2;
      // The content point under the fingers stays under the fingers.
      const px = cx + (fx - cx - base.tx) / base.s;
      const py = cy + (fy - cy - base.ty) / base.s;
      const z = Math.max(1, Math.min(LAYER_MAX, s2));
      apply(clamp(z, fx - cx - z * (px - cx), fy - cy - z * (py - cy)));
    };
    const wheel = (e: WheelEvent) => {
      const p = poseRef.current;
      if (e.ctrlKey) {
        e.preventDefault();
        const { fx, fy } = local(e.clientX, e.clientY);
        zoomAt(p.s * Math.exp(-e.deltaY / 120), fx, fy);
      } else if (p.s > 1.01) {
        e.preventDefault();
        apply(clamp(p.s, p.tx - e.deltaX, p.ty - e.deltaY));
      }
    };
    let pinch: { d: number; base: Pose } | null = null;
    let drag: { x: number; y: number; base: Pose } | null = null;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const mid = (t: TouchList) => local((t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2);
    const touchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinch = { d: dist(e.touches), base: poseRef.current };
        drag = null;
      } else if (e.touches.length === 1 && poseRef.current.s > 1.01) drag = { x: e.touches[0].clientX, y: e.touches[0].clientY, base: poseRef.current };
    };
    const touchMove = (e: TouchEvent) => {
      if (pinch && e.touches.length === 2) {
        e.preventDefault();
        const { fx, fy } = mid(e.touches);
        zoomAt((pinch.base.s * dist(e.touches)) / pinch.d, fx, fy, pinch.base);
      } else if (drag && e.touches.length === 1) {
        e.preventDefault();
        apply(clamp(drag.base.s, drag.base.tx + e.touches[0].clientX - drag.x, drag.base.ty + e.touches[0].clientY - drag.y));
      }
    };
    const touchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
      if (!e.touches.length) drag = null;
    };
    let mouse: { x: number; y: number; base: Pose } | null = null;
    let moved = false;
    const down = (e: MouseEvent) => {
      moved = false;
      if (poseRef.current.s > 1.01) mouse = { x: e.clientX, y: e.clientY, base: poseRef.current };
    };
    const move = (e: MouseEvent) => {
      if (!mouse) return;
      if (Math.abs(e.clientX - mouse.x) + Math.abs(e.clientY - mouse.y) > 4) moved = true;
      if (moved) apply(clamp(mouse.base.s, mouse.base.tx + e.clientX - mouse.x, mouse.base.ty + e.clientY - mouse.y));
    };
    // A drag is not a tap: the click that ends it does not open anything.
    const click = (e: MouseEvent) => {
      if (moved) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    };
    const up = () => {
      mouse = null;
    };
    const noDrag = (e: Event) => e.preventDefault();
    el.addEventListener('dragstart', noDrag);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('touchstart', touchStart, { passive: true });
    el.addEventListener('touchmove', touchMove, { passive: false });
    el.addEventListener('touchend', touchEnd);
    el.addEventListener('mousedown', down);
    el.addEventListener('click', click, true);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      el.removeEventListener('dragstart', noDrag);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('touchstart', touchStart);
      el.removeEventListener('touchmove', touchMove);
      el.removeEventListener('touchend', touchEnd);
      el.removeEventListener('mousedown', down);
      el.removeEventListener('click', click, true);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  return (
    <View ref={box as never} style={[StyleSheet.absoluteFill, { overflow: 'hidden', ...({ touchAction: 'none' } as object) }]} testID={testID} {...({ dataSet: { zoom: pose.s.toFixed(2) } } as object)}>
      <View style={{ width, height, transform: [{ translateX: pose.tx }, { translateY: pose.ty }, { scale: pose.s }] }}>{children}</View>
    </View>
  );
}
