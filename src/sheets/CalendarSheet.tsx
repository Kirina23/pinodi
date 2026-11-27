// ☰ → Календарь: tasks with a date go to a calendar on the iPhone (one way, Pinodi → Calendar).
// Google, Outlook and iCloud calendars are all here once their accounts are added in iPhone
// Settings — Pinodi never asks for a Google sign-in. iOS asks for access the first time.
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { calendarStatus, openCalendarSettings, requestCalendar, writableCalendars, type CalInfo, type CalStatus } from '../calendar/calendar';
import { Icon } from '../components/Icon';
import { Btn, SheetTitle, T, Tap } from '../components/ui';
import { getLang, t } from '../i18n';
import { taskCount } from '../i18n/format';
import { syncedCount } from '../model/calendarSync';
import type { CalendarSettings } from '../model/types';
import { useApp } from '../state/AppState';
import { haptic } from '../state/haptic';
import { useUI } from '../state/UI';
import { C } from '../theme/tokens';

export function CalendarSheet() {
  const ui = useUI();
  const app = useApp();
  const cal = app.data.settings.calendar;
  const on = !!cal?.on;
  const [status, setStatus] = useState<CalStatus | null>(null);
  const [calendars, setCalendars] = useState<CalInfo[] | null>(null);

  const save = (patch: Partial<CalendarSettings>) => app.updateSettings({ calendar: { on: false, calendarId: '', links: {}, ...cal, ...patch } });

  const load = async () => {
    const list = await writableCalendars().catch(() => [] as CalInfo[]);
    setCalendars(list);
    return list;
  };

  useEffect(() => {
    let alive = true;
    calendarStatus().then(async (v) => {
      if (!alive) return;
      setStatus(v);
      if (v !== 'granted') return;
      const list = await load();
      // The chosen calendar was removed from the iPhone: the default one takes over.
      if (alive && cal?.on && list.length && !list.some((c) => c.id === cal.calendarId)) save({ calendarId: (list.find((c) => c.isDefault) ?? list[0]).id });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = async () => {
    if (on) {
      save({ on: false });
      haptic('light');
      ui.toast(t('calOff'));
      return;
    }
    let v = status ?? (await calendarStatus());
    if (v === 'undetermined') v = await requestCalendar();
    setStatus(v);
    if (v !== 'granted') return;
    const list = calendars?.length ? calendars : await load();
    if (!list.length) return;
    const keep = cal?.calendarId && list.some((c) => c.id === cal.calendarId) ? cal.calendarId : (list.find((c) => c.isDefault) ?? list[0]).id;
    save({ on: true, calendarId: keep });
    haptic('success');
    ui.toast(t('calOn'));
  };

  const denied = status === 'denied';
  const n = syncedCount(cal);

  return (
    <View>
      <SheetTitle title={t('calendar')} onClose={ui.closeSheet} closeLabel={t('close')} />
      <T style={styles.intro}>{t('calIntro')}</T>

      {denied ? (
        <View style={styles.banner} testID="cal-denied">
          <T style={styles.bannerText}>{t('calDenied')}</T>
          <Btn kind="secondary" title={t('openSettings')} onPress={openCalendarSettings} style={{ marginTop: 10 }} testID="cal-settings" />
        </View>
      ) : null}

      <View style={[styles.group, denied && !on && { opacity: 0.5 }]}>
        <Tap
          style={styles.row}
          onPress={toggle}
          // Without access it cannot be turned on, but it can always be turned off.
          disabled={denied && !on}
          accessibilityRole="switch"
          accessibilityState={{ checked: on, disabled: denied && !on }}
          aria-checked={on}
          accessibilityLabel={`${t('calSwitch')}. ${t('calSwitchNote')}`}
          testID="cal-switch"
        >
          <View style={{ flex: 1 }}>
            <T style={styles.label}>{t('calSwitch')}</T>
            <T style={styles.note}>{on && n ? t('calSynced', { tasks: taskCount(n, getLang()) }) : t('calSwitchNote')}</T>
          </View>
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Switch value={on} disabled={denied && !on} trackColor={{ true: C.ink, false: '#d9d6cd' }} thumbColor="#ffffff" {...({ activeThumbColor: '#ffffff' } as object)} ios_backgroundColor="#d9d6cd" />
          </View>
        </Tap>
      </View>

      {on && status === 'granted' && calendars ? (
        calendars.length ? (
          <>
            <T style={styles.caption}>{t('calWhich')}</T>
            <View style={styles.group} accessibilityRole="radiogroup">
              {calendars.map((c, i) => {
                const picked = c.id === cal?.calendarId;
                return (
                  <Tap
                    key={c.id}
                    style={[styles.row, styles.calRow, i > 0 && styles.sep]}
                    onPress={() => {
                      if (picked) return;
                      haptic('select');
                      save({ calendarId: c.id });
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: picked }}
                    aria-checked={picked}
                    accessibilityLabel={`${c.title}, ${c.source}`}
                    testID={`cal-pick-${c.id}`}
                  >
                    <View style={[styles.dot, { backgroundColor: c.color }]} />
                    <View style={{ flex: 1 }}>
                      <T style={styles.label} numberOfLines={1}>
                        {c.title}
                      </T>
                      <T style={styles.note} numberOfLines={1}>
                        {c.isDefault ? `${c.source} · ${t('calDefault')}` : c.source}
                      </T>
                    </View>
                    {picked ? <Icon name="check" size={18} weight="semibold" /> : null}
                  </Tap>
                );
              })}
            </View>
          </>
        ) : (
          <T style={styles.caption} testID="cal-none">
            {t('calNone')}
          </T>
        )
      ) : null}

      <T style={styles.footer}>{t('calHowTime')}</T>
      <T style={styles.footer} testID="cal-google">
        {t('calGoogle')}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 14, lineHeight: 20, color: C.muted, marginBottom: 16 },
  group: { borderWidth: 1, borderColor: C.line, borderRadius: 16, backgroundColor: C.card, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 11, paddingHorizontal: 14 },
  calRow: { minHeight: 56 },
  sep: { borderTopWidth: 1, borderTopColor: C.line },
  label: { fontSize: 16 },
  note: { fontSize: 12, lineHeight: 16, color: C.muted, marginTop: 2 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  caption: { fontSize: 12, color: C.muted, marginTop: 18, marginBottom: 8, marginHorizontal: 3 },
  footer: { fontSize: 12, lineHeight: 17, color: C.muted, marginTop: 14, marginHorizontal: 3 },
  banner: { backgroundColor: '#fff1cc', borderRadius: 14, padding: 14, marginBottom: 16 },
  bannerText: { fontSize: 13, lineHeight: 19, color: '#5e4c24' },
});
