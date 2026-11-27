// iPhone/iPad: the system calendar (EventKit through expo-calendar). Calendars that came from
// Google, Outlook or iCloud accounts added in iPhone Settings are all here — no sign-in in Pinodi.
// Full access is asked (iOS 17+): without it an event Pinodi made could not be changed or removed.
// Without the native module (an old build) everything quietly does nothing.
import { Linking } from 'react-native';
import type { EventSpec } from '../model/calendarSync';

export type CalStatus = 'granted' | 'denied' | 'undetermined';

export interface CalInfo {
  id: string;
  title: string;
  /** The account: "iCloud", "Gmail", "На iPhone"… */
  source: string;
  color: string;
  isDefault: boolean;
}

type CalendarModule = typeof import('expo-calendar');
let Cal: CalendarModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Cal = require('expo-calendar') as CalendarModule;
} catch {
  Cal = null;
}

function status(v: string | undefined): CalStatus {
  return v === 'granted' || v === 'denied' ? v : 'undetermined';
}

export async function calendarStatus(): Promise<CalStatus> {
  try {
    return Cal ? status((await Cal.getCalendarPermissions()).status) : 'undetermined';
  } catch {
    return 'undetermined';
  }
}

/** Shows the system "Allow access to Calendar?" dialog (only the first time iOS allows it). */
export async function requestCalendar(): Promise<CalStatus> {
  try {
    return Cal ? status((await Cal.requestCalendarPermissions()).status) : 'denied';
  } catch {
    return 'denied';
  }
}

/** Calendars Pinodi may write to; the iPhone's default calendar first. */
export async function writableCalendars(): Promise<CalInfo[]> {
  if (!Cal) return [];
  let defId = '';
  try {
    defId = Cal.getDefaultCalendarSync().id;
  } catch {
    defId = '';
  }
  const all = await Cal.getCalendars(Cal.EntityTypes.EVENT);
  return all
    .filter((c) => c.allowsModifications)
    .map((c) => ({ id: c.id, title: c.title, source: c.source?.name ?? '', color: c.color ?? '#8e8e93', isDefault: c.id === defId }))
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.source.localeCompare(b.source) || a.title.localeCompare(b.title));
}

function details(spec: EventSpec) {
  return { title: spec.title, notes: spec.notes, allDay: spec.allDay, startDate: new Date(spec.start), endDate: new Date(spec.end), alarms: [] };
}

/** Returns the new event's id. */
export async function createEvent(calendarId: string, spec: EventSpec): Promise<string> {
  if (!Cal) throw new Error('Calendar is not available');
  const calendar = await Cal.ExpoCalendar.get(calendarId);
  const event = await calendar.createEvent(details(spec));
  return event.id;
}

/** Throws if the event is gone (the person deleted it in Calendar): the caller makes a new one. */
export async function updateEvent(eventId: string, spec: EventSpec): Promise<void> {
  if (!Cal) throw new Error('Calendar is not available');
  const event = await Cal.ExpoCalendarEvent.get(eventId);
  await event.update(details(spec));
}

/** An event that is already gone counts as removed. */
export async function deleteEvent(eventId: string): Promise<void> {
  if (!Cal) return;
  try {
    const event = await Cal.ExpoCalendarEvent.get(eventId);
    await event.delete();
  } catch {
    // already gone
  }
}

export function openCalendarSettings() {
  Linking.openSettings();
}
