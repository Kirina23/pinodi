// Web stand (and any non-iOS platform): the same zoomable box as on iPhone (ZoomBox.ios.tsx),
// drawn by hand — pinch on a touch screen or on a trackpad (the browser reports it as ctrl + wheel),
// drag to move a zoomed or tall picture, wheel to scroll a tall one. Tap (without moving) → onTap.
import { Image, type ImageContentFit } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { C } from '../theme/tokens';

export interface ZoomBoxProps {
  source: number | { uri: string } | null;
  width: number;
  height: number;
  contentHeight: number;
  radius?: number;
  fit?: ImageContentFit;
  onTap?: () => void;
  onZoom?: (zoomed: boolean) => void;
  /** Two fingers spread → this (e.g. open full screen) instead of zooming in the box. */
  onPinch?: () => void;
  resetKey?: number;
  label?: string;
  testID?: string;
}

export const ZOOM_MAX = 5;

interface Pose {
  s: number;
  x: number;
  y: number;
}

export function ZoomBox({ source, width, height, contentHeight, radius = 18, fit = 'contain', onTap, onZoom, onPinch, resetKey, label, testID }: ZoomBoxProps) {
  const ch = Math.max(contentHeight, height);
  const place = (s: number, x: number, y: number): Pose => {
    const z = Math.max(1, Math.min(ZOOM_MAX, s));
    const w = width * z;
    const h = ch * z;
    return {
      s: z,
      x: w <= width ? (width - w) / 2 : Math.min(0, Math.max(width - w, x)),
      y: h <= height ? (height - h) / 2 : Math.min(0, Math.max(height - h, y)),
    };
  };
  const [pose, setPose] = useState<Pose>(() => place(1, 0, 0));
  const poseRef = useRef(pose);
  const box = useRef<unknown>(null);
  const moved = useRef(false);
  const cfg = useRef({ width, height, ch, onZoom, onPinch });
  cfg.current = { width, height, ch, onZoom, onPinch };

  const apply = (p: Pose) => {
    const was = poseRef.current.s > 1.02;
    poseRef.current = p;
    setPose(p);
    const now = p.s > 1.02;
    if (now !== was) cfg.current.onZoom?.(now);
  };

  // A new size (rotation, another photo) or a reset from outside: start again.
  useEffect(() => {
    apply(place(1, 0, 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, contentHeight, resetKey]);

  useEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (!el || !el.addEventListener) return;
    const local = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      return { px: cx - r.left, py: cy - r.top };
    };
    const zoomAt = (factor: number, px: number, py: number) => {
      const p = poseRef.current;
      const s2 = Math.max(1, Math.min(ZOOM_MAX, p.s * factor));
      const ux = (px - p.x) / p.s;
      const uy = (py - p.y) / p.s;
      apply(place(s2, px - ux * s2, py - uy * s2));
    };
    const canMove = () => poseRef.current.s > 1.02 || cfg.current.ch > cfg.current.height + 1;

    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        if (cfg.current.onPinch) {
          if (e.deltaY < 0) cfg.current.onPinch();
          return;
        }
        const { px, py } = local(e.clientX, e.clientY);
        zoomAt(Math.exp(-e.deltaY / 120), px, py);
        return;
      }
      if (!canMove()) return;
      const p = poseRef.current;
      const next = place(p.s, p.x - e.deltaX, p.y - e.deltaY);
      // At the edge the page (the sheet) scrolls on instead.
      if (Math.abs(next.y - p.y) < 0.5 && Math.abs(next.x - p.x) < 0.5) return;
      e.preventDefault();
      apply(next);
    };

    let pinch: { d: number; s: number; ux: number; uy: number } | null = null;
    let drag: { x: number; y: number; px: number; py: number } | null = null;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const touchStart = (e: TouchEvent) => {
      moved.current = false;
      if (e.touches.length === 2) {
        const p = poseRef.current;
        const { px, py } = local((e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
        pinch = { d: dist(e.touches), s: p.s, ux: (px - p.x) / p.s, uy: (py - p.y) / p.s };
        drag = null;
      } else if (e.touches.length === 1 && canMove()) {
        const p = poseRef.current;
        drag = { x: e.touches[0].clientX, y: e.touches[0].clientY, px: p.x, py: p.y };
      }
    };
    const touchMove = (e: TouchEvent) => {
      if (pinch && e.touches.length === 2) {
        e.preventDefault();
        moved.current = true;
        if (cfg.current.onPinch) {
          if (dist(e.touches) / pinch.d > 1.06) {
            pinch = null;
            cfg.current.onPinch();
          }
          return;
        }
        const s2 = Math.max(1, Math.min(ZOOM_MAX, (pinch.s * dist(e.touches)) / pinch.d));
        const { px, py } = local((e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
        apply(place(s2, px - pinch.ux * s2, py - pinch.uy * s2));
      } else if (drag && e.touches.length === 1) {
        const dx = e.touches[0].clientX - drag.x;
        const dy = e.touches[0].clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true;
        if (!moved.current) return;
        e.preventDefault();
        apply(place(poseRef.current.s, drag.px + dx, drag.py + dy));
      }
    };
    const touchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
      if (!e.touches.length) drag = null;
    };
    let mouse: { x: number; y: number; px: number; py: number } | null = null;
    const down = (e: MouseEvent) => {
      moved.current = false;
      if (!canMove()) return;
      const p = poseRef.current;
      mouse = { x: e.clientX, y: e.clientY, px: p.x, py: p.y };
    };
    const move = (e: MouseEvent) => {
      if (!mouse) return;
      const dx = e.clientX - mouse.x;
      const dy = e.clientY - mouse.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true;
      if (moved.current) apply(place(poseRef.current.s, mouse.px + dx, mouse.py + dy));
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
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      el.removeEventListener('dragstart', noDrag);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('touchstart', touchStart);
      el.removeEventListener('touchmove', touchMove);
      el.removeEventListener('touchend', touchEnd);
      el.removeEventListener('mousedown', down);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View
      ref={box as never}
      style={{ width, height, borderRadius: radius, overflow: 'hidden', backgroundColor: C.soft, position: 'relative', ...({ touchAction: 'none', cursor: pose.s > 1.02 || ch > height + 1 ? 'grab' : 'zoom-in' } as object) }}
      testID={testID}
      {...({ dataSet: { zoom: pose.s.toFixed(2), y: Math.round(pose.y) } } as object)}
    >
      <Pressable
        onPress={() => {
          if (!moved.current) onTap?.();
          moved.current = false;
        }}
        disabled={!onTap}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={{ position: 'absolute', left: pose.x, top: pose.y, width: width * pose.s, height: ch * pose.s }}
      >
        <Image source={source} style={{ width: '100%', height: '100%' }} contentFit={fit} transition={120} />
      </Pressable>
    </View>
  );
}
