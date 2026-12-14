// One task in the compact list view (1.2 step 4, table №3: «Grid vs. Compact list … so 10+
// cards stay scannable»): a small picture, the title, the date (or when it was done), the colour
// label and the round check — or «Return» on the «Done» board. Tap opens, long press (right click
// on the stand) opens the card menu, swipe right completes (see Swipe).
import { Image } from 'expo-image';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { CHECK_MOTION, LEAVE } from '../model/checkMotion';
import { CheckMark } from './CheckMark';
import { getLang, t } from '../i18n';
import { shortDate } from '../i18n/format';
import { cardSubtitle, fileKindLabel } from '../model/logic';
import type { Task } from '../model/types';
import { mediaSource } from '../storage/media';
import { C } from '../theme/tokens';
import { TagDot } from './ColorPicker';
import { Icon } from './Icon';
import { T, Tap } from './ui';
import { tourRef } from '../state/tourTargets';

export function TaskRow(p: { task: Task; w: number; h: number; today: Date; completing?: boolean; doneBoard?: boolean; noTag?: boolean; tourCheck?: boolean; onOpen: () => void; onLongPress: () => void; onCheck: () => void }) {
  const { task } = p;
  const lang = getLang();
  const cover = task.cover;
  const img = cover ? mediaSource(cover.kind === 'video' ? cover.poster : cover.uri) : null;
  const name = task.title || (cover ? t('untitled') : task.files[0] ? task.files[0].name : t('untitled'));
  const sub = p.doneBoard && task.doneAt ? t('doneOn', { date: shortDate(new Date(task.doneAt), lang) }) : cardSubtitle(task, p.today, lang);
  const shownDone = p.completing ? !task.done : task.done;

  const fade = useRef(new Animated.Value(1)).current;
  // 1.3: the row gives under the finger like a card does (a small squeeze, a soft spring back).
  const press = useRef(new Animated.Value(1)).current;
  const squeeze = (to: number) => Animated.spring(press, { toValue: to, useNativeDriver: Platform.OS !== 'web', speed: to < 1 ? 50 : 18, bounciness: to < 1 ? 0 : 6 }).start();
  useEffect(() => {
    if (p.completing) Animated.timing(fade, { toValue: 0, duration: CHECK_MOTION.leaveMs, delay: CHECK_MOTION.leaveDelay, easing: Easing.bezier(0.5, 0, 0.75, 0), useNativeDriver: true }).start();
    else fade.setValue(1);
  }, [p.completing, fade]);

  // Web stand: right click = long press.
  const webRef = useRef<any>(null);
  const live = useRef(p);
  live.current = p;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = webRef.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    const menu = (e: MouseEvent) => {
      e.preventDefault();
      live.current.onLongPress();
    };
    el.addEventListener('contextmenu', menu);
    return () => el.removeEventListener('contextmenu', menu);
  }, []);

  return (
    <Animated.View ref={webRef} style={[styles.row, { width: p.w, height: p.h, opacity: fade.interpolate({ inputRange: LEAVE.input, outputRange: LEAVE.opacity }), transform: [{ translateY: fade.interpolate({ inputRange: LEAVE.input, outputRange: LEAVE.translateY }) }, { scale: Animated.multiply(fade.interpolate({ inputRange: LEAVE.input, outputRange: LEAVE.scale }), press) }] }]} pointerEvents={p.completing ? 'none' : 'auto'}>
      <Pressable
        style={({ pressed }) => [styles.press, pressed && { backgroundColor: C.pressed }]}
        onPressIn={() => squeeze(0.985)}
        onPressOut={() => squeeze(1)}
        onPress={p.onOpen}
        onLongPress={p.onLongPress}
        delayLongPress={Platform.OS === 'web' ? 550 : 380}
        accessibilityRole="button"
        accessibilityLabel={t('openTask', { name })}
        accessibilityHint={sub || undefined}
        testID={`card-${task.id}`}
      >
        <View style={styles.thumb}>
          {img ? (
            <Image source={img} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} recyclingKey={task.id} />
          ) : (
            <Icon name={task.files.length ? 'file' : 'text'} size={20} color={C.muted} />
          )}
          {cover?.kind === 'video' ? (
            <View style={styles.play}>
              <Icon name="play" size={10} color="#fff" />
            </View>
          ) : null}
        </View>
        <View style={styles.copy}>
          <T style={[styles.title, shownDone && styles.strike]} numberOfLines={1} maxFontSizeMultiplier={1.25}>
            {name}
          </T>
          {sub || (!cover && task.files[0]) ? (
            <T style={styles.sub} numberOfLines={1} maxFontSizeMultiplier={1.25}>
              {sub || fileKindLabel(task.files[0], lang)}
            </T>
          ) : null}
        </View>
        {task.color && !p.noTag ? <TagDot color={task.color} size={10} testID={`tag-${task.id}`} /> : null}
      </Pressable>
      {p.doneBoard ? (
        <Tap style={styles.restore} onPress={p.onCheck} scale accessibilityLabel={t('restoreNamed', { name })} testID={`restore-${task.id}`}>
          <Icon name="undo" size={14} color={C.ink} />
          <T style={styles.restoreText} maxFontSizeMultiplier={1.2}>
            {t('ctxRestore')}
          </T>
        </Tap>
      ) : (
        <CheckMark
          kind="row"
          style={styles.check}
          done={shownDone}
          play={!!p.completing && shownDone}
          onPress={p.onCheck}
          label={shownDone ? t('restoreNamed', { name }) : t('completeNamed', { name })}
          measureRef={p.tourCheck ? tourRef('check') : undefined}
          testID={`check-${task.id}`}
        />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  press: { flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 9, paddingRight: 4 },
  thumb: { width: 52, height: 52, borderRadius: 12, overflow: 'hidden', backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', left: 4, top: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: 'rgba(24,24,22,0.62)', alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontSize: 16, fontWeight: '600', color: C.ink, letterSpacing: -0.2 },
  strike: { textDecorationLine: 'line-through', color: C.muted },
  sub: { fontSize: 13, color: C.muted },
  check: { width: 52, height: '100%', alignItems: 'center', justifyContent: 'center' },
  restore: { height: 36, marginRight: 10, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, borderRadius: 18, backgroundColor: C.soft },
  restoreText: { fontSize: 13, fontWeight: '600', color: C.ink },
});
