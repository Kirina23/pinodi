// 1.3: reminders are planned again the moment notifications are allowed (before, only when the
// app went to the background — so a reminder set right after «Allow» could be missed).
type Listener = () => void;
const listeners = new Set<Listener>();

export function onNotifyGranted(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function notifyGranted() {
  listeners.forEach((fn) => fn());
}
