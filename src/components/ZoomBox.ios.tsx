// iPhone/iPad: the photo in an open task. A tall picture (a document, a long screenshot) fills the
// width and scrolls down inside its box (Liza, 26.11.2026: «хочу его листать вниз»). Tap → onTap.
// With onPinch, two fingers do not zoom inside the box (27.11: «не в каком-то окошечке»): as soon
// as the fingers spread, onPinch opens the photo on the whole screen; the box springs back.
import { Image, type ImageContentFit } from 'expo-image';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { C } from '../theme/tokens';

export interface ZoomBoxProps {
  source: number | { uri: string } | null;
  width: number;
  /** The box. */
  height: number;
  /** The picture at full width; taller than the box → it scrolls inside. */
  contentHeight: number;
  radius?: number;
  fit?: ImageContentFit;
  onTap?: () => void;
  /** Called when the picture becomes zoomed in (true) or back to normal (false). */
  onZoom?: (zoomed: boolean) => void;
  /** Two fingers spread → this (e.g. open full screen) instead of zooming in the box. */
  onPinch?: () => void;
  /** Change it to put the box back to normal size (e.g. when the full-screen view closes). */
  resetKey?: number;
  label?: string;
  testID?: string;
}

export const ZOOM_MAX = 5;

export function ZoomBox({ source, width, height, contentHeight, radius = 18, fit = 'contain', onTap, onZoom, onPinch, resetKey, label, testID }: ZoomBoxProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const zoomed = useRef(false);
  const tall = contentHeight > height + 1;
  const imgH = Math.max(contentHeight, height);

  // A long picture: flash the scroll bar once, so it is clear there is more below.
  useEffect(() => {
    if (!tall) return;
    const t = setTimeout(() => ref.current?.flashScrollIndicators(), 450);
    return () => clearTimeout(t);
  }, [tall]);

  const fired = useRef(false);
  useEffect(() => {
    fired.current = false;
    if (zoomed.current) ref.current?.scrollResponderZoomTo({ x: 0, y: 0, width, height, animated: false });
    zoomed.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (onPinch && !fired.current && (e.nativeEvent.zoomScale ?? 1) > 1.04) {
      fired.current = true;
      onPinch();
    }
    const z = (e.nativeEvent.zoomScale ?? 1) > 1.02;
    if (z !== zoomed.current) {
      zoomed.current = z;
      onZoom?.(z);
    }
  };

  return (
    <ScrollView
      ref={ref}
      style={{ width, height, borderRadius: radius, backgroundColor: C.soft }}
      maximumZoomScale={onPinch ? 1.25 : ZOOM_MAX}
      minimumZoomScale={1}
      bouncesZoom
      centerContent
      nestedScrollEnabled
      alwaysBounceVertical={false}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={tall}
      scrollEventThrottle={48}
      onScroll={onScroll}
      testID={testID}
    >
      <Pressable onPress={onTap} disabled={!onTap} accessibilityRole="imagebutton" accessibilityLabel={label} accessibilityHint={label}>
        <Image source={source} style={{ width, height: imgH }} contentFit={fit} transition={120} accessibilityIgnoresInvertColors />
      </Pressable>
    </ScrollView>
  );
}
