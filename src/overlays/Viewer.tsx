// #viewer — the whole photo on black, pinch / double-tap zoom, − 100% + buttons, share.
// Like Apple's Photos (Liza, 27.11.2026): the photo has the WHOLE screen to zoom and move in —
// the buttons float over it, one tap hides / shows them, a pull down closes it (iPhone).
// iPhone uses UIScrollView's native zoom (smooth, with bounce); the web stand scales by transform.
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, Share, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { Icon } from '../components/Icon';
import { IconButton, T, Tap } from '../components/ui';
import { useScreen } from '../hooks/useScreen';
import { t } from '../i18n';
import { mediaSource, shareableUri } from '../storage/media';
import { useUI } from '../state/UI';
import { C } from '../theme/tokens';

const MAX = 5;

export function ViewerHost() {
  const ui = useUI();
  const scr = useScreen();
  const v = ui.viewer;
  const fade = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(v);
  const [scale, setScale] = useState(1);
  const [stage, setStage] = useState({ w: scr.width, h: scr.height });
  const scroll = useRef<ScrollViewInstance>(null);
  const offset = useRef({ x: 0, y: 0 });
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The buttons over the photo: one tap hides them, another brings them back.
  const [chrome, setChrome] = useState(true);
  const chromeV = useRef(new Animated.Value(1)).current;
  // Pulling the photo down (at normal size) dims it; let go far enough — it closes.
  const pull = useRef(new Animated.Value(0)).current;
  const showChrome = (on: boolean) => {
    setChrome(on);
    Animated.timing(chromeV, { toValue: on ? 1 : 0, duration: 180, useNativeDriver: true }).start();
  };

  useEffect(() => {
    if (v) {
      setShown(v);
      setScale(1);
      setChrome(true);
      chromeV.setValue(1);
      pull.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    } else if (shown) Animated.timing(fade, { toValue: 0, duration: 160, useNativeDriver: true }).start(({ finished }) => finished && setShown(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);

  if (!shown) return null;
  const src = mediaSource(shown.media.uri);
  const ios = Platform.OS === 'ios';

  const zoomTo = (next: number, cx?: number, cy?: number) => {
    const s = Math.max(1, Math.min(MAX, next));
    if (ios && scroll.current) {
      // Rect (in content coordinates at scale 1) that should fill the stage.
      const cur = scale || 1;
      const centerX = cx ?? (offset.current.x + stage.w / 2) / cur;
      const centerY = cy ?? (offset.current.y + stage.h / 2) / cur;
      const w = stage.w / s;
      const h = stage.h / s;
      scroll.current.scrollResponderZoomTo({ x: centerX - w / 2, y: centerY - h / 2, width: w, height: h, animated: true });
    }
    setScale(s);
  };

  const onTap = (x: number, y: number) => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      lastTap.current = 0;
      if (tapTimer.current) clearTimeout(tapTimer.current);
      zoomTo(scale > 1 ? 1 : 2.5, x, y);
    } else {
      lastTap.current = now;
      // A single tap (no second one follows): hide or show the buttons.
      if (tapTimer.current) clearTimeout(tapTimer.current);
      tapTimer.current = setTimeout(() => showChrome(!chrome), 290);
    }
  };

  const share = async () => {
    try {
      const url = await shareableUri(shown.media.uri);
      // A photo goes with «Отправлено с Pinodi» as its caption, where the other app takes one (1.2).
      if (url) await Share.share(shown.media.kind === 'image' ? { url, message: t('sentFrom'), title: shown.title } : { url, title: shown.title });
      else ui.toast(t('shareFailed'));
    } catch {
      ui.toast(t('shareFailed'));
    }
  };

  // A tall picture (a document, a long screenshot) fills the width and scrolls down, like a page;
  // anything else fits the screen whole.
  const ratio = shown.media.width && shown.media.height ? shown.media.height / shown.media.width : 0;
  const imgH = ratio && stage.w * ratio > stage.h ? Math.round(stage.w * ratio) : stage.h;
  const image = <Image source={src} style={{ width: stage.w, height: imgH }} contentFit="contain" accessibilityLabel={shown.title} />;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fade }]} accessibilityViewIsModal testID="viewer">
      <StatusBar style="light" hidden={!chrome} />
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: pull.interpolate({ inputRange: [0, 260], outputRange: [1, 0.35], extrapolate: 'clamp' }) }]}
        onLayout={(e) => setStage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        testID="viewer-stage"
      >
        {ios ? (
          <ScrollView
            ref={scroll}
            style={{ flex: 1 }}
            maximumZoomScale={MAX}
            minimumZoomScale={1}
            centerContent
            bouncesZoom
            alwaysBounceVertical
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
              offset.current = e.nativeEvent.contentOffset;
              const z = e.nativeEvent.zoomScale;
              if (z && Math.abs(z - scale) > 0.01) setScale(z);
              pull.setValue((z ?? 1) <= 1.01 && e.nativeEvent.contentOffset.y < 0 ? -e.nativeEvent.contentOffset.y : 0);
            }}
            onScrollEndDrag={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
              if ((e.nativeEvent.zoomScale ?? 1) <= 1.01 && e.nativeEvent.contentOffset.y < -90) ui.closeViewer();
            }}
          >
            <Pressable onPress={(e) => onTap(e.nativeEvent.locationX, e.nativeEvent.locationY)}>{image}</Pressable>
          </ScrollView>
        ) : (
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={imgH > stage.h} testID="viewer-scroll">
            <Pressable style={{ overflow: 'hidden' }} onPress={(e) => onTap(e.nativeEvent.locationX, e.nativeEvent.locationY)} testID="viewer-photo">
              <View style={{ transform: [{ scale }] }}>{image}</View>
            </Pressable>
          </ScrollView>
        )}
      </Animated.View>
      <Animated.View pointerEvents={chrome ? 'box-none' : 'none'} style={[styles.topWrap, { opacity: chromeV }]} testID="viewer-chrome">
        <View style={[styles.top, { paddingTop: 13 + scr.insets.top, paddingLeft: 15 + scr.insets.left, paddingRight: 15 + scr.insets.right }]}>
          <IconButton icon="close" dark label={t('closePhoto')} onPress={ui.closeViewer} iconSize={18} testID="viewer-close" />
          <T style={styles.title} numberOfLines={1}>
            {shown.title}
          </T>
          <IconButton icon="share" dark label={t('sharePhoto')} onPress={share} testID="viewer-share" />
        </View>
      </Animated.View>
      <Animated.View pointerEvents={chrome ? 'box-none' : 'none'} style={[styles.bottomWrap, { opacity: chromeV, paddingBottom: 24 + scr.insets.bottom }]}>
        <T style={styles.hint}>{t('viewerHint')}</T>
        <View style={styles.tools}>
          <Tap style={styles.zoomBtn} onPress={() => zoomTo(scale / 1.35)} accessibilityLabel={t('zoomOut')} testID="zoom-out">
            <Icon name="minus" size={20} color="#deded7" />
          </Tap>
          <Tap scale style={[styles.zoomBtn, styles.reset]} onPress={() => zoomTo(1)} accessibilityLabel={t('resetZoom')} testID="zoom-reset">
            <T style={{ color: '#deded7', fontSize: 12 }}>{Math.round(scale * 100)}%</T>
          </Tap>
          <Tap style={styles.zoomBtn} onPress={() => zoomTo(scale * 1.35)} accessibilityLabel={t('zoomIn')} testID="zoom-in">
            <Icon name="plus" size={20} color="#deded7" />
          </Tap>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: C.viewer, zIndex: 30 },
  // The buttons float over the photo on a soft dark band, so the photo has the whole screen.
  topWrap: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: 'rgba(14,14,12,0.42)' },
  bottomWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(14,14,12,0.42)' },
  // .viewer-top{padding:calc(13px + safe-top) 15px 10px;gap:8px}  span{font-size:13px;max-width:60%}
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingBottom: 10 },
  title: { color: '#fff', fontSize: 13, maxWidth: '60%' },
  // .viewer-hint{color:#888;font-size:11px;padding:7px 20px 0}
  hint: { color: '#a3a39c', fontSize: 11, textAlign: 'center', paddingTop: 9, paddingHorizontal: 20 },
  // .zoom-tools{padding:15px 20px calc(24px + safe-bottom);gap:22px}  button{44px;background:#ffffff12;border-radius:50%}
  tools: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 22, paddingTop: 15, paddingHorizontal: 20 },
  zoomBtn: { minWidth: 44, minHeight: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.07)', alignItems: 'center', justifyContent: 'center' },
  reset: { width: 76, borderRadius: 20 },
});
