// Swipe a card or a row, like Notes (1.2): separate round buttons with a caption under each appear
// on the board's background beside the card.
//  • Right: «Выполнить» (on «Выполненные»: «Вернуть»). Swipe half way and let go — it stays open,
//    tap the button; swipe all the way — done on its own (a light vibration says «far enough»).
//  • Left (list view only, the grid cards are too narrow): «Поделиться», «Список», «Удалить».
// Only a clearly sideways movement starts a swipe, so scrolling the board is untouched. One card is
// open at a time; tapping the open card, scrolling or opening another one closes it.
// The decisions (how far, when it opens, when it runs) are pure: model/layout.ts, tested.
import { useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { SWIPE, captionSize, slideOutMs, swipeEnd, swipeRubber, swipeSizes } from '../model/layout';
import { haptic } from '../state/haptic';
import { C } from '../theme/tokens';
import { Icon, type IconName } from './Icon';
import { T, Tap } from './ui';
import { t } from '../i18n';

export type SwipeKind = 'done' | 'share' | 'list' | 'delete';
export interface SwipeAction {
  kind: SwipeKind;
  icon: IconName;
  label: string;
  color: string;
}

const native = Platform.OS !== 'web';
let openNow: { close: () => void } | null = null;
/** Closes whichever card is swiped open (the board calls it when it scrolls). */
export function closeOpenSwipe() {
  openNow?.close();
}

export function Swipe({
  width,
  height,
  radius,
  lead,
  trail,
  disabled,
  stays,
  onAction,
  style,
  children,
  testID,
}: {
  width: number;
  height: number;
  radius: number;
  lead: SwipeAction;
  trail?: SwipeAction[];
  disabled?: boolean;
  /** A repeating task stays on the board after «Выполнить» (it moves to its next date). */
  stays?: boolean;
  onAction: (kind: SwipeKind) => void;
  style?: ViewStyle;
  children: React.ReactNode;
  testID?: string;
}) {
  const x = useRef(new Animated.Value(0)).current;
  const at = useRef(0); // where the card rests: 0, open left (lead) or open right (−trail)
  const past = useRef(false);
  // The finger has already moved a little before the swipe is recognised; count that too, so the card follows the finger.
  const slop = useRef(0);
  // 1 once the right swipe is far enough to run on its own: the button then rides with the card's edge.
  const armed = useRef(new Animated.Value(0)).current;
  const [open, setOpen] = useState(false);
  const size = swipeSizes(width, height, !!trail?.length);
  const live = useRef({ size, width, disabled, stays, onAction });
  live.current = { size, width, disabled, stays, onAction };
  const me = useRef({ close: () => {} }).current;

  const settle = (to: number, vx = 0) => {
    at.current = to;
    arm(false);
    setOpen(to !== 0);
    if (to !== 0) {
      if (openNow && openNow !== me) openNow.close();
      openNow = me;
    } else if (openNow === me) openNow = null;
    // A soft spring that starts at the finger's speed, so letting go never jerks.
    Animated.spring(x, { toValue: to, useNativeDriver: native, stiffness: 380, damping: 34, mass: 1, velocity: Math.max(-3, Math.min(3, vx)) * 1000 }).start();
  };
  const arm = (on: boolean) => Animated.spring(armed, { toValue: on ? 1 : 0, useNativeDriver: native, stiffness: 500, damping: 30 }).start();
  const close = () => settle(0);
  me.close = close;

  const run = (kind: SwipeKind, from = 0, vx = 0) => {
    const s = live.current;
    if (kind === 'done' && !s.stays) {
      // The card slides away, then the board takes it off.
      at.current = 0;
      setOpen(false);
      if (openNow === me) openNow = null;
      Animated.timing(x, { toValue: live.current.width, duration: slideOutMs(from, live.current.width, vx), easing: Easing.out(Easing.cubic), useNativeDriver: native }).start(() => {
        arm(false);
        s.onAction(kind);
        setTimeout(() => x.setValue(0), 450);
      });
      return;
    }
    close();
    s.onAction(kind);
  };

  const move = (dx: number) => {
    const { size: s } = live.current;
    const v = Math.min(swipeRubber(at.current + dx, -s.trail, live.current.width), live.current.width);
    x.setValue(v);
    const over = v >= s.full;
    if (over !== past.current) {
      past.current = over;
      arm(over);
      haptic(over ? 'medium' : 'select');
    }
  };
  const release = (dx: number, vx: number) => {
    const { size: s } = live.current;
    const v = at.current + dx;
    const end = swipeEnd(v, vx, s);
    if (end === 'full') run('done', v, vx);
    else if (end === 'lead') settle(s.lead, vx);
    else if (end === 'trail') settle(-s.trail, vx);
    else settle(0, vx);
  };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_e, g) => {
        const take = !live.current.disabled && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 2;
        if (take) slop.current = g.dx;
        return take;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        past.current = false;
      },
      onPanResponderMove: (_e, g) => move(slop.current + g.dx),
      onPanResponderRelease: (_e, g) => release(slop.current + g.dx, g.vx),
      onPanResponderTerminate: () => settle(at.current),
    }),
  ).current;

  const room = SWIPE.pill + SWIPE.gap;
  // Far enough to run: the «Выполнить» button leaves its place and rides at the card's edge, a little bigger.
  const ride = Animated.multiply(armed, Animated.add(x, -size.lead).interpolate({ inputRange: [0, 10000], outputRange: [0, 10000], extrapolateLeft: 'clamp' }));
  const button = (a: SwipeAction, side: 'lead' | 'trail', show: Animated.AnimatedInterpolation<number>) => (
    <Animated.View
      key={a.kind}
      style={[
        styles.slot,
        {
          width: side === 'lead' ? SWIPE.pad + room : room,
          opacity: show,
          transform: side === 'lead'
            ? [{ translateX: ride }, { scale: Animated.add(show.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }), Animated.multiply(armed, 0.08)) }]
            : [{ scale: show.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
        },
      ]}
    >
      <Tap scale style={[styles.pill, { height: size.pillH, backgroundColor: a.color }]} onPress={() => run(a.kind)} accessibilityLabel={a.label} testID={`${testID}-${a.kind}`}>
        <Icon name={a.icon} size={20} color="#fff" weight="semibold" />
      </Tap>
      <T style={[styles.caption, { fontSize: captionSize(a.label, side === 'lead' ? SWIPE.pad + room : room) }]} numberOfLines={1} testID={`${testID}-${a.kind}-label`}>
        {a.label}
      </T>
    </Animated.View>
  );
  const showLead = x.interpolate({ inputRange: [0, size.lead * 0.4, size.lead], outputRange: [0, 0.4, 1], extrapolate: 'clamp' });
  const showTrail = x.interpolate({ inputRange: [-Math.max(size.trail, 1), -Math.max(size.trail, 1) * 0.4, 0], outputRange: [1, 0.4, 0], extrapolate: 'clamp' });

  return (
    // Clipped to its own place: on the grid a card never slides over its neighbour.
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]} {...pan.panHandlers} testID={testID}>
      <View style={[StyleSheet.absoluteFill, styles.under]} pointerEvents={open ? 'box-none' : 'none'}>
        <View style={styles.side}>{button(lead, 'lead', showLead)}</View>
        {trail?.length ? <View style={[styles.side, styles.trail]}>{trail.map((a) => button(a, 'trail', showTrail))}</View> : null}
      </View>
      <Animated.View style={{ transform: [{ translateX: x }] }}>
        {children}
        {/* While open, a tap on the card closes it instead of opening the task (VoiceOver says «Закрыть», 1.3). */}
        {open ? <Tap style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={t('close')} testID={`${testID}-shut`} /> : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  under: { flexDirection: 'row', justifyContent: 'space-between' },
  side: { flexDirection: 'row', alignItems: 'center', paddingLeft: 0 },
  trail: { paddingRight: SWIPE.pad - SWIPE.gap / 2 },
  slot: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  pill: { width: SWIPE.pill, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  caption: { color: C.muted, textAlign: 'center', alignSelf: 'stretch' },
});
