// The first-launch tour (1.2, table №18, jer_uin): four short steps over the real screen — the
// screen dims, the thing being explained stays lit, a small card says what it does. It never
// disappears by itself: «Next» (the last step: «Got it») or ✕. Tapping the lit thing also goes on.
// Steps whose target isn't on the screen (no cards yet) are skipped.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, IconButton, T, serif } from '../components/ui';
import { t } from '../i18n';
import { TOUR_STEPS, holeFor, tipPlacement, type Rect, type TourTarget } from '../model/tour';
import { useApp } from '../state/AppState';
import { useUI } from '../state/UI';
import { measureTarget } from '../state/tourTargets';
import { C } from '../theme/tokens';

const TEXT: Record<TourTarget, { title: Parameters<typeof t>[0]; text: Parameters<typeof t>[0] }> = {
  add: { title: 'tourAddTitle', text: 'tourAddText' },
  check: { title: 'tourCheckTitle', text: 'tourCheckText' },
  card: { title: 'tourCardTitle', text: 'tourCardText' },
  edit: { title: 'tourEditTitle', text: 'tourEditText' },
};

export function TourHost() {
  const ui = useUI();
  return ui.tour ? <Tour /> : null;
}

function Tour() {
  const ui = useUI();
  const app = useApp();
  const win = useWindowDimensions();
  const ins = useSafeAreaInsets();
  // Only the steps whose target is on the screen, in order.
  const [steps, setSteps] = useState<{ id: TourTarget; rect: Rect }[] | null>(null);
  const [i, setI] = useState(0);
  const [tip, setTip] = useState({ width: Math.min(340, win.width - 32), height: 180 });
  const a = useRef(new Animated.Value(0)).current;

  const measureAll = useCallback(async () => {
    const found: { id: TourTarget; rect: Rect }[] = [];
    for (const id of TOUR_STEPS) {
      const rect = await measureTarget(id);
      if (rect) found.push({ id, rect });
    }
    return found;
  }, []);

  const finish = useCallback(() => {
    app.updateSettings({ tourDone: true });
    Animated.timing(a, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => ui.endTour());
  }, [a, app, ui]);

  // Measure once the board has settled, and again when the screen turns or resizes.
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(async () => {
      const found = await measureAll();
      if (!alive) return;
      if (!found.length) {
        app.updateSettings({ tourDone: true });
        ui.endTour();
        return;
      }
      setSteps(found);
      Animated.timing(a, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }, 60);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.width, win.height]);

  useEffect(() => setTip((x) => ({ ...x, width: Math.min(340, win.width - 32) })), [win.width]);

  if (!steps) return <View style={StyleSheet.absoluteFill} pointerEvents="auto" testID="tour" />;
  const step = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;
  const hole = holeFor(step.id, step.rect);
  const place = tipPlacement(hole, tip, win, { top: ins.top, bottom: ins.bottom });
  const next = () => (last ? finish() : setI(i + 1));
  const words = TEXT[step.id];
  const B = Math.max(win.width, win.height) * 2;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: a }]} testID="tour" accessibilityViewIsModal>
      {/* The dim layer: one view with a very thick border; its inner edge is the lit area with
          rounded corners (inner radius = outer radius − border). It also takes every tap. */}
      <Pressable
        accessible={false}
        style={[styles.dim, { left: hole.x - B, top: hole.y - B, width: hole.width + 2 * B, height: hole.height + 2 * B, borderWidth: B, borderRadius: hole.radius + B }]}
        testID="tour-dim"
      />
      <Pressable style={[styles.lit, { left: hole.x, top: hole.y, width: hole.width, height: hole.height, borderRadius: hole.radius }]} onPress={next} accessibilityLabel={t(words.title)} testID={`tour-lit-${step.id}`} />

      <View
        style={[styles.tip, { left: place.x, top: place.y, width: tip.width }]}
        onLayout={(e) => {
          const h = Math.round(e.nativeEvent.layout.height);
          if (Math.abs(h - tip.height) > 1) setTip((x) => ({ ...x, height: h }));
        }}
        testID={`tour-step-${step.id}`}
      >
        <View style={styles.tipHead}>
          <T style={[serif, styles.title]} accessibilityRole="header">
            {t(words.title)}
          </T>
          <IconButton icon="close" label={t('close')} plain size={36} iconSize={16} onPress={finish} testID="tour-close" />
        </View>
        <T style={styles.text}>{t(words.text)}</T>
        <View style={styles.tipFoot}>
          <View style={styles.dots} accessible accessibilityLabel={t('tourStep', { n: i + 1, total: steps.length })}>
            {steps.map((s, k) => (
              <View key={s.id} style={[styles.dot, k === i && styles.dotOn]} />
            ))}
          </View>
          <Btn title={last ? t('gotIt') : t('tourNext')} onPress={next} style={styles.next} testID="tour-next" />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dim: { position: 'absolute', borderColor: C.tourDim },
  lit: { position: 'absolute', borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)' },
  tip: { position: 'absolute', backgroundColor: C.card, borderRadius: 22, paddingTop: 10, paddingBottom: 14, paddingLeft: 18, paddingRight: 10, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
  tipHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 22, color: C.ink, flexShrink: 1, paddingTop: 4 },
  text: { fontSize: 15, lineHeight: 21, color: C.muted, marginTop: 4, marginRight: 8 },
  tipFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginRight: 4 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.line },
  dotOn: { backgroundColor: C.ink, width: 16 },
  next: { minHeight: 40, paddingHorizontal: 18 },
});
