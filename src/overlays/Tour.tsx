// The first-launch tour (1.2, table №18, jer_uin): four short steps over the real screen — the
// screen dims, the thing being explained stays lit, a small card says what it does. It never
// disappears by itself: «Next» (the last step: «Got it») or ✕. Tapping the lit thing also goes on.
// 1.3: the screen dims the moment the tour is asked for, the light opens and glides between the
// targets, a ring pulses around the lit thing, and «Next» ticks in the hand.
// Steps whose target isn't on the screen (no cards yet) are skipped.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, IconButton, T, serif } from '../components/ui';
import { t } from '../i18n';
import { TOUR_STEPS, holeFor, tipPlacement, type Rect, type TourTarget } from '../model/tour';
import { useApp } from '../state/AppState';
import { useUI } from '../state/UI';
import { useFold } from '../hooks/useScreen';
import { haptic } from '../state/haptic';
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

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => alive && setReduce(!!v))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => setReduce(!!v));
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

function Tour() {
  const ui = useUI();
  const app = useApp();
  const win = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const reduce = useReduceMotion();
  // iPhone Duo: the tip stays off the hinge when the device is half folded.
  const fold = useFold();
  // Only the steps whose target is on the screen, in order.
  const [steps, setSteps] = useState<{ id: TourTarget; rect: Rect }[] | null>(null);
  const [i, setI] = useState(0);
  const [tip, setTip] = useState({ width: Math.min(340, win.width - 32), height: 180 });
  const a = useRef(new Animated.Value(0)).current;
  // 1.3 (Лиза: «в начале неприятно, когда инструкция»): the light starts as the whole screen —
  // nothing dark yet — and the dimming gathers softly around the first target while it fades in
  // (an iris, not a black screen that then opens a pinhole). Then it glides from one target to the
  // next, and a soft ring pulses around the lit thing to draw the eye.
  const geo = useRef({
    x: new Animated.Value(0),
    y: new Animated.Value(0),
    w: new Animated.Value(win.width),
    h: new Animated.Value(win.height),
    r: new Animated.Value(44),
  }).current;
  const entered = useRef(false);
  // The white edge of the lit area shows only once the light has gathered (no frame around the whole screen).
  const edge = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const tipA = useRef(new Animated.Value(0)).current;
  const loop = useRef<Animated.CompositeAnimation | null>(null);

  const measureAll = useCallback(async () => {
    const found: { id: TourTarget; rect: Rect }[] = [];
    for (const id of TOUR_STEPS) {
      const rect = await measureTarget(id);
      if (rect) found.push({ id, rect });
    }
    return found;
  }, []);

  const finish = useCallback(() => {
    loop.current?.stop();
    app.updateSettings({ tourDone: true });
    Animated.timing(a, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => ui.endTour());
  }, [a, app, ui]);

  // The targets are measured once the board has settled (the menu sheet is still sliding away when
  // the tour is started from it), and again on rotation. Nothing dims before there is something to
  // light: the dimming and the light come together.
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(async () => {
      const found = await measureAll();
      if (!alive) return;
      if (!found.length) {
        finish();
        return;
      }
      setSteps(found);
    }, steps ? 60 : 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.width, win.height]);

  useEffect(() => setTip((x) => ({ ...x, width: Math.min(340, win.width - 32) })), [win.width]);

  const step = steps ? steps[Math.min(i, steps.length - 1)] : null;
  const hole = step ? holeFor(step.id, step.rect) : null;

  // Move the light to the current target; then the tip comes in and the ring starts to pulse.
  useEffect(() => {
    if (!hole) return;
    loop.current?.stop();
    pulse.setValue(0);
    tipA.setValue(0);
    const to = { x: hole.x, y: hole.y, w: hole.width, h: hole.height, r: hole.radius };
    const keys = ['x', 'y', 'w', 'h', 'r'] as const;
    const afterMove = () => {
      Animated.timing(edge, { toValue: 1, duration: 180, useNativeDriver: false }).start();
      Animated.timing(tipA, { toValue: 1, duration: reduce ? 120 : 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      if (reduce) return;
      loop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 1300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.delay(250),
        ]),
      );
      loop.current.start();
    };
    const first = !entered.current;
    entered.current = true;
    if (first) Animated.timing(a, { toValue: 1, duration: reduce ? 200 : 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    if (reduce) {
      keys.forEach((k) => geo[k].setValue(to[k]));
      afterMove();
      return;
    }
    // The first time slower and softer (the light gathers in), then brisk between steps.
    const spring = first ? { stiffness: 120, damping: 20 } : { stiffness: 230, damping: 26 };
    Animated.parallel(keys.map((k) => Animated.spring(geo[k], { toValue: to[k], useNativeDriver: false, mass: 1, ...spring }))).start();
    // The tip doesn't wait for the spring to rest: it comes in as the light arrives.
    const timer = setTimeout(afterMove, first ? 360 : 170);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.id, hole?.x, hole?.y, hole?.width, hole?.height, reduce]);

  useEffect(() => () => loop.current?.stop(), []);

  const B = Math.max(win.width, win.height) * 2;
  // The dim layer: one view with a very thick border; its inner edge is the lit area with rounded
  // corners (inner radius = outer radius − border). It also takes every tap.
  const dim = (
    <Animated.View
      pointerEvents="auto"
      style={[
        styles.dim,
        {
          left: Animated.add(geo.x, -B),
          top: Animated.add(geo.y, -B),
          width: Animated.add(geo.w, 2 * B),
          height: Animated.add(geo.h, 2 * B),
          borderWidth: B,
          borderRadius: Animated.add(geo.r, B),
        },
      ]}
      testID="tour-dim"
    />
  );

  if (!step || !hole || !steps) {
    return (
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: a }]} pointerEvents="auto" testID="tour">
        {dim}
      </Animated.View>
    );
  }
  const last = i >= steps.length - 1;
  const place = tipPlacement(hole, tip, win, { top: ins.top, bottom: ins.bottom, left: ins.left, right: ins.right }, 14, fold);
  const next = () => {
    if (last) {
      haptic('light');
      finish();
      return;
    }
    haptic('select');
    setI(i + 1);
  };
  const words = TEXT[step.id];
  const lift = place.side === 'above' ? -10 : 10;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: a }]} testID="tour" accessibilityViewIsModal>
      {dim}
      <Animated.View style={[styles.litBox, { left: geo.x, top: geo.y, width: geo.w, height: geo.h, borderRadius: geo.r }]}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.litEdge, { borderRadius: geo.r, opacity: edge }]} />
        {/* The pulse (its own layer: native-driven, while the box above moves on the JS side). */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulse,
            {
              borderRadius: hole.radius,
              opacity: pulse.interpolate({ inputRange: [0, 0.12, 1], outputRange: [0, 0.75, 0] }),
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.28] }) }],
            },
          ]}
        />
        <Pressable style={StyleSheet.absoluteFill} onPress={next} accessibilityLabel={t(words.title)} testID={`tour-lit-${step.id}`} />
      </Animated.View>

      <Animated.View
        style={[
          styles.tip,
          { left: place.x, top: place.y, width: tip.width, opacity: tipA, transform: [{ translateY: tipA.interpolate({ inputRange: [0, 1], outputRange: [lift, 0] }) }, { scale: tipA.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }] },
        ]}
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
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dim: { position: 'absolute', borderColor: C.tourDim },
  litBox: { position: 'absolute' },
  litEdge: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)' },
  pulse: { position: 'absolute', left: -2, top: -2, right: -2, bottom: -2, borderWidth: 3, borderColor: 'rgba(255,255,255,0.95)' },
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
