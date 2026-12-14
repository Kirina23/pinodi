// Bottom sheet like the prototype's <dialog class="sheet">: slides up, dims the app,
// closes on backdrop tap or by dragging the grabber down. On iPad it is a centred card.
// iPhone Duo: never on the fold — bottom half when standing ("laptop"), right half as a book.
// 1.3: a task sheet keeps its top bar (close, share, …) in place while the rest scrolls
// (<SheetPinned>), and a bottom sheet stays down to the screen's edge when the keyboard opens —
// the keyboard lies over the sheet, as in Apple's apps, so its rounded corners show the sheet,
// not the dimmed board.
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, KeyboardAvoidingView, LayoutAnimation, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View, type KeyboardEvent } from 'react-native';
import { useScreen } from '../hooks/useScreen';
import { useUI, type SheetRoute } from '../state/UI';
import { keyboardCover, sheetPadBottom } from '../model/layout';
import { C } from '../theme/tokens';
import { t } from '../i18n';

export function routeKey(r: SheetRoute) {
  const id = 'id' in r ? r.id ?? '' : '';
  return `${r.name}:${id}:${'text' in r && r.text ? 't' : ''}`;
}

/** Sheets whose top bar stays put while the content scrolls (they wrap themselves in <SheetPinned>). */
export const PINNED_SHEETS: ReadonlySet<SheetRoute['name']> = new Set<SheetRoute['name']>(['detail', 'note']);

interface Frame {
  /** horizontal padding of the sheet's content */
  pad: number;
  /** pulling the pinned bar down closes the sheet, as the grabber does */
  drag: ReturnType<typeof PanResponder.create>['panHandlers'];
  /** bottom padding of the scrolling content */
  bottom: number;
}
const FrameCtx = createContext<Frame | null>(null);

// 1.3 (Duo): the width a sheet's content really has. A photo sized from the screen ran past the
// sheet's edge where the sheet is narrower than the screen: next to the camera strip, on one side
// of the fold, in Split View.
const ContentWidthCtx = createContext<number | null>(null);
/** Inner width of the open sheet (null outside a sheet). */
export function useSheetContentWidth(): number | null {
  return useContext(ContentWidthCtx);
}

/**
 * The top bar stays where it is; only what is under it scrolls (1.3, Владислав: «пришлось
 * вернуться наверх, чтобы закрыть карточку»). A thin line under the bar shows once content
 * has scrolled beneath it.
 */
export function SheetPinned({ header, children, testID }: { header: React.ReactNode; children: React.ReactNode; testID?: string }) {
  const frame = useContext(FrameCtx);
  const [lined, setLined] = useState(false);
  if (!frame) {
    return (
      <View>
        {header}
        {children}
      </View>
    );
  }
  return (
    <View style={styles.frame}>
      <View {...frame.drag} style={[styles.pinned, { paddingHorizontal: frame.pad }, lined && styles.pinnedLined]} testID={testID ? `${testID}-bar` : undefined}>
        {header}
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingHorizontal: frame.pad, paddingBottom: frame.bottom }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        bounces
        scrollEventThrottle={16}
        onScroll={(e) => {
          const on = e.nativeEvent.contentOffset.y > 2;
          if (on !== lined) setLined(on);
        }}
        testID={testID ? `${testID}-scroll` : undefined}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function SheetHost({ render }: { render: (r: SheetRoute) => React.ReactNode }) {
  const ui = useUI();
  const scr = useScreen();
  const scrRef = useRef(scr);
  scrRef.current = scr;
  const [route, setRoute] = useState<SheetRoute | null>(ui.sheet);
  const routeRef = useRef(route);
  routeRef.current = route;
  const shown = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);
  // The keyboard's height over a bottom sheet (iPhone). A centred card (iPad, Duo as a book) still
  // moves up out of its way, as before.
  const [kb, setKb] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const follow = (e: KeyboardEvent, h: number) => {
      // The same timing curve as the keyboard itself (this is what KeyboardAvoidingView does) —
      // only while a sheet is on screen, so nothing else on the board gets animated by it.
      if (routeRef.current) {
        const ms = Math.max(10, e.duration || 0);
        LayoutAnimation.configureNext({ duration: ms, update: { duration: ms, type: LayoutAnimation.Types.keyboard } });
      }
      setKb(h);
    };
    const a = Keyboard.addListener('keyboardWillChangeFrame', (e) => follow(e, keyboardCover(scrRef.current.height, e.endCoordinates.screenY)));
    const b = Keyboard.addListener('keyboardWillHide', (e) => follow(e, 0));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  useEffect(() => {
    if (ui.sheet) {
      closing.current = false;
      if (!route) {
        drag.setValue(0);
        setRoute(ui.sheet);
        // A spring like iOS sheets: quick to arrive, settles softly, no bounce past the top.
        Animated.spring(shown, { toValue: 1, useNativeDriver: Platform.OS !== 'web', stiffness: 280, damping: 30, mass: 1, overshootClamping: true }).start();
      } else {
        if (Platform.OS === 'ios') LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
        drag.setValue(0);
        setRoute(ui.sheet);
      }
    } else if (route && !closing.current) {
      closing.current = true;
      Animated.timing(shown, { toValue: 0, duration: 210, easing: Easing.in(Easing.quad), useNativeDriver: Platform.OS !== 'web' }).start(({ finished }) => {
        if (finished && closing.current) setRoute(null);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.sheet]);

  // Drag the grabber down to close (like an iOS sheet).
  const uiRef = useRef(ui);
  uiRef.current = ui;
  const dragOf = (fromTouch: boolean) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => fromTouch,
      // 1.3: a task's pinned top bar can be pulled down too — only a clearly downward drag, so its
      // buttons still take their taps.
      onMoveShouldSetPanResponder: (_, g) => (fromTouch ? g.dy > 4 : g.dy > 8 && g.dy > Math.abs(g.dx) * 1.5),
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 1.1) uiRef.current.closeSheet();
        else Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
      },
      onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(),
    });
  const [pan] = useState(() => dragOf(true));
  const [barPan] = useState(() => dragOf(false));

  if (!route) return null;

  const { insets, wide, short, fold, width, height } = scr;
  const book = fold?.dir === 'vertical' ? fold : null;
  const laptop = fold?.dir === 'horizontal' ? fold : null;
  const centred = wide && !laptop;

  // Where the sheet may live.
  const areaTop = laptop ? laptop.y + laptop.height + 8 : short ? Math.max(8, insets.top + 8) : insets.top + 24;
  // Safe areas one edge at a time (iPhone Duo outer screen: 84 pt camera strip on the right).
  const areaLeft = book ? book.x + book.width + 16 : insets.left;
  const areaRight = book ? Math.max(16, insets.right + 12) : insets.right;
  const areaBottom = centred ? Math.max(22, insets.bottom + 12) : 0;

  // Bottom sheet: the keyboard lies over its lower part, the sheet's own background fills that part.
  const under = centred ? 0 : kb;
  const pinned = PINNED_SHEETS.has(route.name);
  const sheetW = Math.min(560, width - areaLeft - areaRight);
  const frame: Frame = { pad: scr.narrow ? 15 : 20, drag: barPan.panHandlers, bottom: sheetPadBottom({ card: centred || !!book, keyboard: under, homeBar: insets.bottom }) };

  const translateY = Animated.add(shown.interpolate({ inputRange: [0, 1], outputRange: [centred ? 40 : Math.min(700, height), 0] }), drag);

  return (
    // 1.3: while a sheet slides away nothing in it takes a tap (a quick second tap on «Добавить»
    // added the task twice).
    <View style={StyleSheet.absoluteFill} pointerEvents={ui.sheet ? 'box-none' : 'none'} testID={ui.sheet ? undefined : 'sheet-closing'}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.backdrop, opacity: shown }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={ui.closeSheet} accessibilityLabel={t('close')} accessibilityRole="button" testID="sheet-backdrop" />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        enabled={centred}
        style={[StyleSheet.absoluteFill, { paddingTop: areaTop, paddingLeft: areaLeft, paddingRight: areaRight, paddingBottom: areaBottom, justifyContent: centred && !book ? 'center' : 'flex-end', alignItems: 'center' }]}
        pointerEvents="box-none"
      >
        <Animated.View
          accessibilityViewIsModal
          testID="sheet"
          style={[
            styles.sheet,
            { width: sheetW, transform: [{ translateY }], paddingBottom: under },
            centred || book ? styles.sheetCard : null,
            centred && !book ? { opacity: shown } : null,
          ]}
        >
          <View {...pan.panHandlers} style={styles.grabZone} hitSlop={{ top: 6, bottom: 6 }} testID="sheet-grabber">
            <View style={styles.grabber} />
          </View>
          {/* Keyed by the sheet: a sheet opened from far down the menu starts at its top. */}
          <ContentWidthCtx.Provider value={sheetW - 2 * frame.pad}>
          {pinned ? (
            <FrameCtx.Provider value={frame}>
              <View key={routeKey(route)} style={styles.frame}>
                {render(route)}
              </View>
            </FrameCtx.Provider>
          ) : (
            <ScrollView
              key={routeKey(route)}
              style={styles.scroll}
              contentContainerStyle={{ paddingHorizontal: frame.pad, paddingBottom: frame.bottom }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              showsVerticalScrollIndicator={false}
              bounces
            >
              {render(route)}
            </ScrollView>
          )}
          </ContentWidthCtx.Provider>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  // .sheet{max-width:560px;background:var(--bg);border-radius:28px 28px 0 0;padding:12px 20px calc(26px + safe-bottom);box-shadow:0 -10px 70px #0002}
  sheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    flexShrink: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.13,
    shadowRadius: 35,
    shadowOffset: { width: 0, height: -10 },
  },
  sheetCard: { borderRadius: 28 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  frame: { flexShrink: 1, minHeight: 0 },
  pinned: { backgroundColor: C.bg, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'transparent' },
  pinnedLined: { borderBottomColor: C.line },
  // .grabber{width:35px;height:4px;border-radius:9px;background:#d6d3ca;margin:0 auto 16px}
  grabZone: { paddingTop: 12, paddingBottom: 16, alignItems: 'center' },
  grabber: { width: 35, height: 4, borderRadius: 9, backgroundColor: C.grabber },
});
