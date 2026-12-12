import type { Lang } from '../i18n/langs';

export type MediaKind = 'image' | 'video' | 'file';

/**
 * A file attached to a task. `uri` is never an absolute device path:
 *  - "demo:<key>"       bundled example photo/video
 *  - "media/<file>"     a file inside the app's Documents folder (resolved at runtime,
 *                       because iOS changes the container path between app updates)
 *  - "data:…" / "blob:…" only on the web stand
 */
export interface Media {
  id: string;
  name: string;
  kind: MediaKind;
  mime: string;
  uri: string;
  size: number;
  width?: number;
  height?: number;
  /** Seconds (video). */
  duration?: number;
  /** Poster frame for videos, same uri rules. */
  poster?: string;
}

export type CardSize = 0 | 1 | 2 | 3;

export interface Task {
  id: string;
  title: string;
  note: string;
  /** "YYYY-MM-DD" or "" for no date. */
  due: string;
  /** "HH:MM" (24 h) — only together with a date. No time: the task is for the whole day. */
  time?: string;
  /** List id or "" for no list. */
  listId: string;
  done: boolean;
  size: CardSize;
  demo?: boolean;
  /** The picture on the card: an image, or a video (its poster is shown). */
  cover: Media | null;
  /** Other attachments. */
  files: Media[];
  createdAt: number;
  /** A colour label (1.2 step 4): filter chips above the board, a dot on the card. */
  color?: TagColor;
  /** When it was completed (ms) — shown on the «Done» board (1.2 step 4). */
  doneAt?: number;
  /** Repeats (1.2 step 5): completing it puts a done copy in «Done» and moves the date on. Only with a date. */
  repeat?: Repeat;
  /** Monthly repeat: the day of the month it belongs to, when that is 29–31 (31 Jan → 28 Feb → 31 Mar). */
  repeatDay?: number;
  /** Reminder, minutes before the time (1.2 step 5): 0 at the time, 10, 60, 1440; -1 none. Unset: at the time. */
  remind?: number;
}

export const REPEATS = ['day', 'week', 'month'] as const;
export type Repeat = (typeof REPEATS)[number];
/** The reminder choices, in the order shown. */
export const REMINDS = [0, 10, 60, 1440, -1] as const;

/** Colour labels, like Finder tags. */
export const TAG_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const;
export type TagColor = (typeof TAG_COLORS)[number];
/** The dot colours: the same in light and dark mode (they sit on photos as well). */
export const TAG_HEX: Record<TagColor, string> = { red: '#e5484d', orange: '#f08c2e', yellow: '#e9c33a', green: '#3fa66b', blue: '#3b82e0', purple: '#9b6bd8' };

export interface TaskList {
  id: string;
  name: string;
}

export interface AppData {
  version: 1;
  lists: TaskList[];
  tasks: Task[];
  settings: Settings;
}

export interface NotifySettings {
  /** Morning message on days that have tasks with that date. */
  today: boolean;
  /** One gentle "come back" message after 3 days without opening the app. */
  nudge: boolean;
  /** Sunday evening: the plan for the coming week. */
  weekly: boolean;
  /** A task with a time: one message exactly at that time (on unless turned off). */
  atTime?: boolean;
  /** Hour (0–23) of the morning message. */
  hour: number;
}

export interface Settings {
  /** Last known Pro state, so the app works offline right after launch. */
  proCache?: boolean;
  /** The main board's own name instead of "Задачи" (e.g. "Задачи на неделю"). */
  allTitle?: string;
  notify?: NotifySettings;
  /** The app already asked once whether to turn on reminders. */
  notifyAsked?: boolean;
  /** First launch (ms) — the discount offer comes after 3 weeks. */
  firstOpenAt?: number;
  /** When the one-hour discount offer started (ms). It is shown once and never restarts. */
  offerStartedAt?: number;
  /** The "these are example cards — remove them" tip was closed. */
  demoHintHidden?: boolean;
  /** Tasks with a date go to a calendar on the iPhone (one way: Pinodi → Calendar). */
  calendar?: CalendarSettings;
  /** The first-launch tour was finished or closed (1.2). */
  tourDone?: boolean;
  /** «Open to camera»: the camera opens when Pinodi starts or comes back after a while (1.2). */
  openCamera?: boolean;
  /** Board view (1.2 step 4): the photo grid, or a compact list. */
  view?: 'grid' | 'list';
  /** The app's language chosen in the menu (1.2); unset = the device's language. */
  lang?: Lang;
  /** Colour labels turned off in the menu (1.2): no chips, no dots, no «Цвет» row; the colours stay saved. */
  colorsOff?: boolean;
  /** Light or dark chosen in the menu (1.3); unset = as the iPhone. */
  theme?: 'light' | 'dark';
}

/** One task's event in the calendar: which event, in which calendar, made from which version of the task. */
export interface CalendarLink {
  eventId: string;
  calendarId: string;
  /** What the event was made from (title, note, date, time) — when the task changes, the event is updated. */
  sig: string;
}

export interface CalendarSettings {
  on: boolean;
  /** The calendar the person chose ("" = not chosen yet). */
  calendarId: string;
  /** taskId → its event. When sync is off, the events left here are removed from the calendar. */
  links: Record<string, CalendarLink>;
}

/** Which tasks the board shows. */
export type ListFilter = 'all' | 'done' | string;
export type Period = 'all' | 'week' | 'month';
