// Web stand only: a pretend iPhone calendar with two calendars, so the settings and the sync can
// be tried in the browser. Events live in window.__PINODI_CALENDAR__ for the stand's checks.
import { getLang, t } from '../i18n';
import type { EventSpec } from '../model/calendarSync';

export type CalStatus = 'granted' | 'denied' | 'undetermined';
export interface CalInfo {
  id: string;
  title: string;
  source: string;
  color: string;
  isDefault: boolean;
}

const KEY = 'pinodi-stand-calendar';
interface StandEvent extends EventSpec {
  id: string;
  calendarId: string;
}
const g = globalThis as unknown as { __PINODI_CALENDAR__?: Record<string, StandEvent>; localStorage?: Storage };

function events() {
  if (!g.__PINODI_CALENDAR__) {
    try {
      g.__PINODI_CALENDAR__ = JSON.parse(g.localStorage?.getItem(`${KEY}-events`) || '{}');
    } catch {
      g.__PINODI_CALENDAR__ = {};
    }
  }
  return g.__PINODI_CALENDAR__!;
}
function save() {
  try {
    g.localStorage?.setItem(`${KEY}-events`, JSON.stringify(events()));
  } catch {
    // private mode
  }
}

function read(): CalStatus {
  try {
    const v = g.localStorage?.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : 'undetermined';
  } catch {
    return 'undetermined';
  }
}

export async function calendarStatus(): Promise<CalStatus> {
  return read();
}

export async function requestCalendar(): Promise<CalStatus> {
  if (read() === 'undetermined') {
    try {
      g.localStorage?.setItem(KEY, 'granted');
    } catch {
      return 'granted';
    }
  }
  return read();
}

export async function writableCalendars(): Promise<CalInfo[]> {
  // The stand's pretend calendars, named as the phone would name them in that language.
  const lang = getLang();
  return [
    { id: 'stand-icloud', title: t('calendar', {}, lang), source: 'iCloud', color: '#ff9500', isDefault: true },
    { id: 'stand-google', title: t('listWork', {}, lang), source: 'Google', color: '#1a73e8', isDefault: false },
  ];
}

let n = 0;
export async function createEvent(calendarId: string, spec: EventSpec) {
  const id = `ev-${Date.now().toString(36)}-${++n}`;
  events()[id] = { ...spec, id, calendarId };
  save();
  return id;
}

export async function updateEvent(eventId: string, spec: EventSpec) {
  const e = events()[eventId];
  if (!e) throw new Error('Event not found');
  events()[eventId] = { ...e, ...spec };
  save();
}

export async function deleteEvent(eventId: string) {
  delete events()[eventId];
  save();
}

export function openCalendarSettings() {
  // nothing on the stand
}
