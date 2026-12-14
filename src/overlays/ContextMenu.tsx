// Long press on a card → iOS-style preview: the whole photo, blurred background,
// and a menu with the card's actions (complete, edit, share, size & order, delete).
// Two fingers on the photo: it grows out of the preview over the whole screen, like a photo in
// Apple's Photos, and can be moved anywhere; the menu steps aside and the screen goes dark.
// Pinch back — the preview and the menu return (Liza, 27.11.2026).
import { BlurView } from 'expo-blur';
import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '../components/Icon';
import { CardText } from '../components/CardText';
import { ZoomLayer } from '../components/ZoomLayer';
import { T, Tap } from '../components/ui';
import { textCardBox } from '../model/textFit';
import { useScreen } from '../hooks/useScreen';
import { getLang, t } from '../i18n';
import { cardSubtitle, todayNoon } from '../model/logic';
import { mediaSource } from '../storage/media';
import { useApp } from '../state/AppState';
import { useActions } from '../state/actions';
import { useUI, type CtxMenuState } from '../state/UI';
import { C, useScheme } from '../theme/tokens';

const MENU_W = 250;
const ROW_H = 46;

export function ContextMenuHost() {
  const ui = useUI();
  const app = useApp();
  const act = useActions();
  const scr = useScreen();
  const lang = getLang();
  const scheme = useScheme();
  const a = useRef(new Animated.Value(0)).current;
  // Zoom of the full-screen layer: JS-driven (set from the gesture), used for the dark backdrop and
  // the corners; the menu fades on its own native value when zooming starts / ends.
  const zoomV = useRef(new Animated.Value(1)).current;
  const menuShown = useRef(new Animated.Value(1)).current;
  const zoomedRef = useRef(false);
  const [zoomed, setZoomed] = useState(false);
  const [shown, setShown] = useState<CtxMenuState | null>(ui.ctx);
  const onZoom = (z: number) => {
    zoomV.setValue(z);
    const now = z > 1.03;
    if (now === zoomedRef.current) return;
    zoomedRef.current = now;
    setZoomed(now);
    Animated.timing(menuShown, { toValue: now ? 0 : 1, duration: 160, useNativeDriver: true }).start();
  };

  useEffect(() => {
    if (ui.ctx) {
      setShown(ui.ctx);
      setZoomed(false);
      zoomedRef.current = false;
      zoomV.setValue(1);
      menuShown.setValue(1);
      a.setValue(0);
      Animated.timing(a, { toValue: 1, duration: 230, easing: Easing.out(Easing.back(1.2)), useNativeDriver: true }).start();
    } else if (shown) Animated.timing(a, { toValue: 0, duration: 150, useNativeDriver: true }).start(({ finished }) => finished && setShown(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.ctx]);

  if (!shown) return null;
  const task = app.data.tasks.find((x) => x.id === shown.id);
  if (!task) return null;
  const name = task.title || t('untitled');
  const close = ui.closeCtx;
  const run = (fn: () => void) => () => {
    close();
    setTimeout(fn, 120);
  };

  const items: { icon: IconName; label: string; onPress: () => void; danger?: boolean; testID: string }[] = [
    { icon: task.done ? 'undo' : 'done', label: task.done ? t('ctxRestore') : t('ctxComplete'), onPress: run(() => act.toggleDone(task.id)), testID: 'ctx-done' },
    { icon: 'pencil', label: t('edit'), onPress: run(() => (cover || task.files.length ? ui.openSheet({ name: 'editor', id: task.id }) : act.openTask(task.id))), testID: 'ctx-edit' },
    { icon: 'share', label: t('ctxShare'), onPress: run(() => act.shareTasks([task], name)), testID: 'ctx-share' },
    { icon: 'resize', label: t('ctxArrange'), onPress: run(() => ui.setLayout(true)), testID: 'ctx-arrange' },
    { icon: 'trash', label: t('ctxDelete'), onPress: run(() => act.deleteTask(task.id)), danger: true, testID: 'ctx-delete' },
  ];

  // Preview size: the photo's own shape (not the card's crop), within the screen.
  const book = scr.fold?.dir === 'vertical' ? scr.fold : null;
  const laptop = scr.fold?.dir === 'horizontal' ? scr.fold : null;
  // Stay in the half of the screen the card is in (iPhone Duo).
  const right = book && shown.rect.x >= book.x;
  const areaX = right ? book.x + book.width : scr.insets.left;
  const areaW = book ? (right ? scr.width - areaX - scr.insets.right : book.x - scr.insets.left) : scr.width - scr.insets.left - scr.insets.right;
  const areaY = laptop && shown.rect.y >= laptop.y ? laptop.y + laptop.height : scr.insets.top;
  const areaH = laptop ? (shown.rect.y >= laptop.y ? scr.height - areaY - scr.insets.bottom : laptop.y - scr.insets.top) : scr.height - scr.insets.top - scr.insets.bottom;
  const menuH = items.length * ROW_H;
  // Landscape (a wide, low area): photo on the left at full height, menu beside it on the right,
  // like iOS. Under the photo the menu would leave it only a strip of the screen.
  const GAP = 20;
  const side = areaW > areaH * 1.15 && areaW >= MENU_W + GAP + 260;
  const maxW = side ? Math.min(areaW - MENU_W - GAP - 48, 820) : Math.min(areaW - 48, 380);
  const maxH = side ? Math.max(120, areaH - 32) : Math.max(120, areaH - menuH - 72);
  const cover = task.cover;
  const ratio = cover?.width && cover?.height ? cover.height / cover.width : shown.rect.height / shown.rect.width;
  let pw = maxW;
  let ph = pw * ratio;
  // A very long picture (a document, a long screenshot) is not squeezed into a thin strip:
  // full width, its top part; the whole of it is in the open task and full screen.
  const long = !!cover && ratio > 2.5;
  if (ph > maxH) {
    ph = maxH;
    if (!long) pw = ph / ratio;
  }
  if (!cover) {
    // Text card: the card's own shape, a bit bigger than on the board.
    pw = Math.min(maxW, 300);
    ph = Math.min(maxH, pw * ratio);
  }
  const groupH = ph + 14 + menuH;
  const top = side ? areaY + (areaH - ph) / 2 : areaY + Math.max(16, (areaH - groupH) / 2);
  const left = side ? areaX + (areaW - (pw + GAP + MENU_W)) / 2 : areaX + (areaW - pw) / 2;
  const menuLeft = side ? left + pw + GAP : Math.min(Math.max(areaX + 16, left + (pw - MENU_W) / 2), areaX + areaW - MENU_W - 16);
  const menuTop = side ? Math.min(Math.max(areaY + 8, top + (ph - menuH) / 2), areaY + areaH - menuH - 8) : top + ph + 14;
  const src = cover ? mediaSource(cover.kind === 'video' ? cover.poster : cover.uri) : null;
  const sub = cardSubtitle(task, todayNoon(), lang);
  const tbox = textCardBox(pw, ph, { layout: false });
  const scale = a.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] });

  return (
    // 1.3: while it fades out, nothing in it takes a tap — a quick second tap on «Выполнить» used
    // to run it twice (done, then back).
    <View style={StyleSheet.absoluteFill} pointerEvents={ui.ctx ? 'auto' : 'none'} testID="ctx-menu">
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: a }]}>
        <BlurView intensity={28} tint={scheme} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: C.ctxDim }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel={t('close')} testID="ctx-backdrop" />
      </Animated.View>
      {src ? (
        <>
          {/* The screen goes dark as the photo grows, like opening it in Photos. */}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.viewer, opacity: zoomV.interpolate({ inputRange: [1, 1.8], outputRange: [0, 0.96], extrapolate: 'clamp' }) }]} />
          <ZoomLayer width={scr.width} height={scr.height} onZoom={onZoom} testID="ctx-zoom">
            <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityElementsHidden importantForAccessibility="no" />
            <Animated.View style={[styles.preview, { left, top, width: pw, height: ph, opacity: a, transform: [{ scale }] }]}>
              <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: Animated.divide(20, zoomV) }]}>
                <Tap style={StyleSheet.absoluteFill} onPress={run(() => act.openTask(task.id))} accessibilityLabel={t('openTask', { name })} accessibilityHint={t('previewZoomHint')} testID="ctx-preview">
                  <Image source={src} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={long ? 'top' : 'center'} transition={120} accessibilityIgnoresInvertColors />
                </Tap>
              </Animated.View>
            </Animated.View>
          </ZoomLayer>
        </>
      ) : (
        <Animated.View style={[styles.preview, { overflow: 'hidden', left, top, width: pw, height: ph, opacity: a, transform: [{ scale }] }]}>
          <Tap style={StyleSheet.absoluteFill} onPress={run(() => act.openTask(task.id))} accessibilityLabel={t('openTask', { name })} testID="ctx-preview">
            {cover?.kind === 'video' ? (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: '#22231f', alignItems: 'center', justifyContent: 'center' }]}>
                <Icon name="play" size={30} color="rgba(255,255,255,0.86)" />
              </View>
            ) : (
              <View style={styles.textPreview}>
                <View style={[styles.textPreviewBox, { top: tbox.top, bottom: tbox.bottom }]}>
                  <CardText text={name} width={tbox.width} height={tbox.height} done={task.done} />
                </View>
                {sub ? <T style={styles.textSub}>{sub}</T> : null}
              </View>
            )}
          </Tap>
        </Animated.View>
      )}
      <Animated.View
        style={[styles.menu, { left: menuLeft, top: menuTop, opacity: Animated.multiply(a, menuShown), transform: [{ scale }] }]}
        pointerEvents={zoomed ? 'none' : 'auto'}
        accessibilityRole="menu"
        testID="ctx-actions"
      >
        <BlurView intensity={60} tint={scheme} style={StyleSheet.absoluteFill} />
        {items.map((it, i) => (
          <Tap highlight key={it.testID} style={[styles.row, i > 0 && styles.sep]} onPress={it.onPress} accessibilityRole="menuitem" accessibilityLabel={it.label} testID={it.testID}>
            <T style={[styles.rowText, it.danger && { color: C.danger }]}>{it.label}</T>
            <Icon name={it.icon} size={19} color={it.danger ? C.danger : C.ink} />
          </Tap>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { position: 'absolute', borderRadius: 20, backgroundColor: C.soft, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 30, shadowOffset: { width: 0, height: 14 } },
  textPreview: { flex: 1, backgroundColor: C.card },
  textPreviewBox: { position: 'absolute', left: 16, right: 16, alignItems: 'center', justifyContent: 'center' },
  textSub: { position: 'absolute', left: 16, right: 16, bottom: 13, textAlign: 'center', fontSize: 12, lineHeight: 15, color: C.muted },
  // iOS context menu: 250 wide, 13pt radius, translucent white, hairline separators.
  menu: { position: 'absolute', width: MENU_W, borderRadius: 14, overflow: 'hidden', backgroundColor: C.menuGlass, shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
  row: { height: ROW_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.menuSep },
  rowText: { fontSize: 17, letterSpacing: -0.4 },
});
