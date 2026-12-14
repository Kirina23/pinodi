// After the launch animation: the first-launch tour (1.2, table №18), or — when the person turned
// it on — «Open to camera» (1.2, table №2): the camera opens at start and when Pinodi comes back
// after OPEN_CAMERA_AFTER_MS away (a quick trip to another app doesn't count).
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { addBlockReason } from '../model/logic';
import { OPEN_CAMERA_AFTER_MS, shouldShowTour } from '../model/tour';
import { useApp } from './AppState';
import { useActions } from './actions';
import { useUI } from './UI';

const g = globalThis as { __PINODI_NO_TOUR__?: boolean; __pinodiAutoCamera?: number };

export function useFirstRun(introDone: boolean) {
  const app = useApp();
  const ui = useUI();
  const act = useActions();
  const ref = useRef({ app, ui, act });
  ref.current = { app, ui, act };

  // Camera now, if nothing else is in the way; silently not, when there is no room for a task.
  const openCamera = useRef(() => {
    const { app: a, ui: u, act: x } = ref.current;
    if (!a.data.settings.openCamera) return;
    if (u.sheet || u.offer || u.tour || u.viewer || u.ctx || u.layout) return;
    if (addBlockReason(a.data, 1, a.pro)) return;
    // The web stand can't open a camera without a tap: it only counts, for the test suites.
    if (Platform.OS === 'web') {
      g.__pinodiAutoCamera = (g.__pinodiAutoCamera ?? 0) + 1;
      return;
    }
    x.pickFiles('camera', x.newFiles);
  }).current;

  const started = useRef(false);
  useEffect(() => {
    if (!introDone || started.current) return;
    started.current = true;
    const noTour = Platform.OS === 'web' && g.__PINODI_NO_TOUR__;
    const timer = setTimeout(() => {
      const { app: a, ui: u } = ref.current;
      if (!noTour && shouldShowTour(a.data)) {
        if (!u.sheet && !u.offer) u.startTour();
      } else openCamera();
      // 1.3: a breath after the launch animation, so the board has landed before the tour begins.
    }, 650);
    return () => clearTimeout(timer);
  }, [introDone, openCamera]);

  useEffect(() => {
    let leftAt = 0;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') leftAt = Date.now();
      else if (s === 'active' && leftAt) {
        const away = Date.now() - leftAt;
        leftAt = 0;
        if (away >= OPEN_CAMERA_AFTER_MS) openCamera();
      }
    });
    return () => sub.remove();
  }, [openCamera]);
}
