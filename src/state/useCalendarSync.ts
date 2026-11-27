// Keeps the chosen iPhone calendar in step with the tasks (see src/model/calendarSync.ts).
// Runs shortly after any change (so typing a title does not touch the calendar on every letter),
// one run at a time; a change that comes during a run starts one more run a moment after it
// (by then the links the run wrote are in the app's data, so nothing is ever made twice).
import { useEffect, useRef } from 'react';
import { getLang } from '../i18n';
import { planSync } from '../model/calendarSync';
import type { CalendarLink } from '../model/types';
import { calendarStatus, createEvent, deleteEvent, updateEvent } from '../calendar/calendar';
import { useApp } from './AppState';

const DELAY = 900;

export function useCalendarSync() {
  const app = useApp();
  const appRef = useRef(app);
  appRef.current = app;
  const running = useRef(false);
  const again = useRef(false);

  const run = useRef(async () => {
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    again.current = false;
    try {
      const cal = appRef.current.data.settings.calendar;
      const ops = planSync(appRef.current.data.tasks, cal, getLang());
      if (!cal || !ops.length) return;
      // Without access nothing can be added or removed; the links stay until access is back.
      if ((await calendarStatus()) !== 'granted') return;
      const links: Record<string, CalendarLink> = { ...cal.links };
      for (const op of ops) {
        try {
          if (op.kind === 'delete') {
            await deleteEvent(op.eventId);
            delete links[op.taskId];
          } else if (op.kind === 'update') {
            try {
              await updateEvent(op.eventId, op.spec);
              links[op.taskId] = { eventId: op.eventId, calendarId: op.calendarId, sig: op.sig };
            } catch {
              // The person deleted the event in Calendar: make it again.
              links[op.taskId] = { eventId: await createEvent(op.calendarId, op.spec), calendarId: op.calendarId, sig: op.sig };
            }
          } else {
            links[op.taskId] = { eventId: await createEvent(op.calendarId, op.spec), calendarId: op.calendarId, sig: op.sig };
          }
        } catch (e) {
          console.warn('Calendar sync', op.kind, e);
        }
      }
      // Only the links are written; on/off and the calendar may have changed during the run
      // (then the next run fixes the rest). Nothing written when nothing worked (e.g. the calendar was removed), so a failing step
      // is not retried in a loop — only on the next change.
      const now = appRef.current.data.settings.calendar;
      if (now && JSON.stringify(links) !== JSON.stringify(cal.links)) appRef.current.updateSettings({ calendar: { ...now, links } });
    } finally {
      running.current = false;
      if (again.current) setTimeout(run, DELAY);
    }
  }).current;

  const { tasks, settings } = app.data;
  useEffect(() => {
    if (!app.ready || !settings.calendar) return;
    const timer = setTimeout(run, DELAY);
    return () => clearTimeout(timer);
  }, [app.ready, tasks, settings.calendar, run]);
}
