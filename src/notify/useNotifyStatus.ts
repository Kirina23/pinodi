// The notification permission as it is right now, kept fresh: read on mount, when the app comes
// back (it may have been changed in the iPhone Settings) and right after «Allow».
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { notifyStatus, onNotifyGranted, type NotifyStatus } from './notify';

export function useNotifyStatus(): [NotifyStatus | null, (s: NotifyStatus) => void] {
  const [st, setSt] = useState<NotifyStatus | null>(null);
  useEffect(() => {
    let alive = true;
    const read = () => {
      notifyStatus().then((v) => {
        if (alive) setSt(v);
      });
    };
    read();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') read();
    });
    const off = onNotifyGranted(read);
    return () => {
      alive = false;
      sub.remove();
      off();
    };
  }, []);
  return [st, setSt];
}
