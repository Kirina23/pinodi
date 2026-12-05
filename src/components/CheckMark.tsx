// The «выполнить» circle on cards and list rows (1.2, the «Новое» variant Liza chose): it sinks under
// the finger; on release a dark disc grows from the middle, the tick draws itself, the circle pops
// and two soft rings spread out and fade. Timings: model/checkMotion.ts.
//  • card: a white circle on the photo, a dark ring inside; done = dark disc with a thin white rim.
//  • row: an ink ring on the board; done = filled ink, the tick in the board colour.
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { CHECK_MOTION as M } from '../model/checkMotion';
import { C, usePalette } from '../theme/tokens';

const APath = Animated.createAnimatedComponent(Path);
const native = Platform.OS !== 'web';
const TICK = 24; // the tick's length in the 24-unit box

type Measurable = { measureInWindow(cb: (x: number, y: number, width: number, height: number) => void): void };

export function CheckMark({
  kind,
  done,
  play,
  onPress,
  disabled,
  label,
  measureRef,
  style,
  testID,
}: {
  kind: 'card' | 'row';
  /** What the circle shows now. */
  done: boolean;
  /** It was just ticked by the person: play the whole thing. */
  play: boolean;
  onPress?: () => void;
  disabled?: boolean;
  label: string;
  measureRef?: (v: Measurable | null) => void;
  style?: ViewStyle;
  testID?: string;
}) {
  const pal = usePalette();
  const press = useRef(new Animated.Value(1)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const fill = useRef(new Animated.Value(done ? 1 : 0)).current;
  const draw = useRef(new Animated.Value(done ? 0 : TICK)).current;
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (play && done) {
      fill.setValue(0);
      draw.setValue(TICK);
      wave1.setValue(0);
      wave2.setValue(0);
      const out = Easing.bezier(0.2, 0.7, 0.3, 1);
      Animated.parallel([
        Animated.spring(fill, { toValue: 1, useNativeDriver: native, stiffness: 420, damping: 19 }),
        Animated.sequence([
          Animated.timing(pop, { toValue: M.pop, duration: M.popMs, easing: Easing.out(Easing.quad), useNativeDriver: native }),
          Animated.spring(pop, { toValue: 1, useNativeDriver: native, stiffness: 300, damping: 12 }),
        ]),
        Animated.timing(draw, { toValue: 0, duration: M.drawMs, delay: M.drawDelay, easing: Easing.bezier(0.6, 0, 0.2, 1), useNativeDriver: false }),
        Animated.timing(wave1, { toValue: 1, duration: M.waveMs, easing: out, useNativeDriver: native }),
        Animated.timing(wave2, { toValue: 1, duration: M.waveMs, delay: M.wave2Delay, easing: out, useNativeDriver: native }),
      ]).start();
    } else if (!play) {
      fill.setValue(done ? 1 : 0);
      draw.setValue(done ? 0 : TICK);
      wave1.setValue(0);
      wave2.setValue(0);
      pop.setValue(1);
    }
  }, [done, play, fill, draw, wave1, wave2, pop]);

  const sink = (to: number) =>
    to < 1
      ? Animated.timing(press, { toValue: to, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: native }).start()
      : Animated.spring(press, { toValue: 1, useNativeDriver: native, stiffness: 380, damping: 14 }).start();

  const card = kind === 'card';
  const size = card ? 30 : 26;
  const waveColor = card ? '#fff' : C.ink;
  const ring = fill.interpolate({ inputRange: [0, 0.3], outputRange: [1, 0], extrapolate: 'clamp' });
  const waveStyle = (w: Animated.Value) => ({
    // Over the circle exactly (a row's circle has a 1.5 pt border the children sit inside).
    top: card ? 0 : -1.5,
    left: card ? 0 : -1.5,
    borderColor: waveColor,
    opacity: w.interpolate({ inputRange: [0, 0.04, 1], outputRange: [0, 0.85, 0] }),
    transform: [{ scale: w.interpolate({ inputRange: [0, 1], outputRange: [1, M.waveScale] }) }],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => sink(M.sink)}
      onPressOut={() => sink(1)}
      disabled={disabled}
      style={[styles.hit, style]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      aria-checked={done}
      accessibilityLabel={label}
      testID={testID}
    >
      <Animated.View
        ref={measureRef}
        collapsable={false}
        style={[card ? styles.disc : [styles.rowRing, { borderColor: C.ink }], { width: size, height: size, borderRadius: size / 2, transform: [{ scale: Animated.multiply(press, pop) }] }]}
      >
        <Animated.View pointerEvents="none" style={[styles.wave, { width: size, height: size, borderRadius: size / 2, borderWidth: card ? 2 : 1.5 }, waveStyle(wave1)]} />
        <Animated.View pointerEvents="none" style={[styles.wave, { width: size, height: size, borderRadius: size / 2, borderWidth: card ? 2 : 1.5 }, waveStyle(wave2)]} />
        {card ? <Animated.View style={[styles.innerRing, { opacity: ring }]} /> : null}
        <Animated.View style={[styles.fill, { top: card ? 3 : -1.5, left: card ? 3 : -1.5, right: card ? 3 : -1.5, bottom: card ? 3 : -1.5, borderRadius: size, backgroundColor: card ? pal.checkDone : C.ink, transform: [{ scale: fill }] }]} />
        <Animated.View style={[styles.tick, { opacity: fill.interpolate({ inputRange: [0, 0.2], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
          <Svg width={card ? 16 : 14} height={card ? 16 : 14} viewBox="0 0 24 24">
            <APath d="M5 12.6l4.6 4.6L19.2 7" fill="none" stroke={card ? '#fff' : pal.bg} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${TICK}`} strokeDashoffset={draw} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { alignItems: 'center', justifyContent: 'center' },
  // .check-inner{30px white circle, shadow 0 1px 7px #0001}
  disc: { backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 3.5, shadowOffset: { width: 0, height: 1 } },
  rowRing: { borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  innerRing: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: C.checkInk },
  fill: { position: 'absolute' },
  tick: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  wave: { position: 'absolute' },
});
