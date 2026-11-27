// iPhone/iPad: a full-screen layer you can pinch-zoom, like a photo in Apple's Photos — the picture
// grows out of its frame over the whole screen and can be dragged anywhere (Liza, 27.11.2026:
// «должно быть как в эпл галерее… а у тебя в каком-то окошечке»). Native UIScrollView zoom: the
// content (children, laid out at width × height) scales around the fingers. onZoom gets the scale.
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

export const LAYER_MAX = 5;

export function ZoomLayer({ width, height, children, onZoom, testID }: { width: number; height: number; children: ReactNode; onZoom?: (z: number) => void; testID?: string }) {
  return (
    <ScrollView
      style={StyleSheet.absoluteFill}
      contentContainerStyle={{ width, height }}
      maximumZoomScale={LAYER_MAX}
      minimumZoomScale={1}
      bouncesZoom
      alwaysBounceVertical={false}
      alwaysBounceHorizontal={false}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={(e) => onZoom?.(e.nativeEvent.zoomScale ?? 1)}
      testID={testID}
    >
      {children}
    </ScrollView>
  );
}
