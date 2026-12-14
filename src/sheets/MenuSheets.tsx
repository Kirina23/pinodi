// ☰ menu, "Период" and the name form (lists and the main board).
import * as Application from 'expo-application';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '../components/Icon';
import { ActionRow, Btn, Field, IconButton, SheetTitle, T, Tap, ThemedSwitch } from '../components/ui';
import { getLang, t } from '../i18n';
import { LANGS, LANG_NAMES, type Lang } from '../i18n/langs';
import { FREE_CARD_LIMIT } from '../model/constants';
import { activeCount, pageTitle, rangeText, shiftAnchor, todayNoon } from '../model/logic';
import { DEFAULT_NOTIFY } from '../model/reminders';
import { notifyStatus, type NotifyStatus } from '../notify/notify';
import type { Period } from '../model/types';
import { setTestPro, testSwitchAvailable } from '../purchases/store';
import { useApp } from '../state/AppState';
import { useUI } from '../state/UI';
import { haptic } from '../state/haptic';
import { ProCard } from '../components/ProCard';
import { ListGroups } from '../screens/Main';
import { C } from '../theme/tokens';

// ☰ — one menu for everything that is not the board itself: the lists (switch, create),
// this board (rename, period, card size, delete list, remove examples) and settings
// (reminders, Pro). Same on iPhone, iPad and iPhone Duo.
export function MenuSheet() {
  const ui = useUI();
  const app = useApp();
  const lang = getLang();
  const custom = ui.list !== 'all' && ui.list !== 'done' && app.data.lists.some((l) => l.id === ui.list);
  const hasDemo = ui.list === 'all' && app.data.tasks.some((x) => x.demo);
  const version = Application.nativeApplicationVersion || '1.3';
  const build = Application.nativeBuildVersion || '1';
  const [status, setStatus] = useState<NotifyStatus | null>(null);
  useEffect(() => {
    let alive = true;
    notifyStatus().then((v) => alive && setStatus(v));
    return () => {
      alive = false;
    };
  }, []);
  const n = app.data.settings.notify ?? DEFAULT_NOTIFY;
  const remindersOn = status === 'granted' && (n.today || n.nudge || n.weekly || n.atTime !== false);
  const cal = app.data.settings.calendar;
  const list = app.data.settings.view === 'list';
  let first = true;
  const isFirst = () => {
    const f = first;
    first = false;
    return f;
  };
  return (
    <View>
      <SheetTitle title={t('menu')} onClose={ui.closeSheet} closeLabel={t('close')} />
      {app.pro ? <ProCard onPress={() => ui.openSheet({ name: 'pro', reason: 'info' })} /> : null}
      <ListGroups
        current={ui.list}
        onPick={(id) => {
          ui.openList(id);
          ui.closeAll();
        }}
      />

      <T style={styles.section} numberOfLines={1}>
        {`${t('thisBoard')} · ${pageTitle(app.data, ui.list, lang)}`}
      </T>
      {ui.list === 'all' || custom ? <ActionRow first={isFirst()} icon="pencil" label={t('renameBoard')} onPress={() => ui.openSheet({ name: 'listForm', id: ui.list, back: { name: 'menu' } })} testID="menu-rename" /> : null}
      {ui.list !== 'done' ? <ActionRow first={isFirst()} icon="calendar" label={t('period')} note={ui.period === 'all' ? t('anyTime') : rangeText(ui.period, ui.anchor, lang)} onPress={() => ui.openSheet({ name: 'period', back: { name: 'menu' } })} testID="menu-period" /> : null}
      {(
        <View style={[styles.viewRow, isFirst() && { borderTopWidth: 0 }]} testID="menu-view">
          <Icon name={list ? 'rows' : 'grid'} size={22} />
          <T style={styles.viewLabel}>{t('viewLabel')}</T>
          <View style={styles.seg} accessibilityRole="radiogroup">
            {(['grid', 'list'] as const).map((v) => {
              const on = (v === 'list') === list;
              return (
                <Tap key={v} scale style={[styles.segBtn, on && styles.segOn]} hitSlop={SEG_SLOP} haptic={on ? undefined : 'select'} onPress={() => app.updateSettings({ view: v === 'list' ? 'list' : undefined })} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} testID={`view-${v}`}>
                  <T style={[styles.segText, on && styles.segTextOn]}>{v === 'grid' ? t('viewGrid') : t('viewList')}</T>
                </Tap>
              );
            })}
          </View>
        </View>
      )}
      {list ? null : (
      <ActionRow
        first={isFirst()}
        icon="resize"
        label={t('cardSize')}
        onPress={() => {
          ui.closeAll();
          ui.setLayout(true);
        }}
        testID="menu-size"
      />
      )}
      {custom ? (
        <ActionRow
          icon="folderMinus"
          label={t('deleteList')}
          danger
          onPress={() => {
            const undo = app.deleteList(ui.list);
            ui.closeAll();
            ui.openList('all');
            ui.toast(t('listDeleted'), { label: t('bringBack'), run: undo });
          }}
          testID="menu-delete-list"
        />
      ) : null}
      {hasDemo ? (
        <ActionRow
          icon="trash"
          label={t('removeExamples')}
          onPress={() => {
            const undo = app.clearExamples();
            ui.closeAll();
            ui.toast(t('examplesRemoved'), { label: t('bringBack'), run: undo });
          }}
          testID="menu-examples"
        />
      ) : null}

      <T style={styles.section}>{t('settingsSection')}</T>
      <ActionRow first icon="bell" label={t('notifications')} note={status === null ? undefined : remindersOn ? t('on') : t('off')} onPress={() => ui.openSheet({ name: 'notify', back: { name: 'menu' } })} testID="menu-notify" />
      <ActionRow icon="calendarSync" label={t('calendar')} note={cal?.on ? t('on') : t('off')} onPress={() => ui.openSheet({ name: 'calendar', back: { name: 'menu' } })} testID="menu-calendar" />
      <ActionRow
        icon="camera"
        label={t('openCamera')}
        onPress={() => app.updateSettings({ openCamera: !app.data.settings.openCamera })}
        right={
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <ThemedSwitch value={!!app.data.settings.openCamera} testID="switch-open-camera" />
          </View>
        }
        selected={!!app.data.settings.openCamera}
        testID="menu-open-camera"
      />
      <ActionRow icon="globe" label={t('language')} note={app.data.settings.lang ? LANG_NAMES[app.data.settings.lang] : t('langDevice')} onPress={() => ui.openSheet({ name: 'language', back: { name: 'menu' } })} testID="menu-language" />
      {/* 1.3: light / dark by hand (Васим, @teoodrii); «Авто» follows the iPhone, as in 1.2. */}
      <View style={styles.viewRow} testID="menu-theme">
        <Icon name="theme" size={22} />
        <T style={styles.viewLabel}>{t('themeLabel')}</T>
        <View style={styles.seg} accessibilityRole="radiogroup">
          {(['auto', 'light', 'dark'] as const).map((v) => {
            const on = (app.data.settings.theme ?? 'auto') === v;
            return (
              <Tap
                key={v}
                scale
                style={[styles.segBtn, styles.segBtnTight, on && styles.segOn]}
                hitSlop={SEG_SLOP}
                onPress={() => {
                  if (on) return;
                  haptic('select');
                  app.updateSettings({ theme: v === 'auto' ? undefined : v });
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                aria-checked={on}
                accessibilityLabel={v === 'auto' ? t('themeAutoLabel') : v === 'light' ? t('themeLight') : t('themeDark')}
                testID={`theme-${v}`}
              >
                <T style={[styles.segText, on && styles.segTextOn]} numberOfLines={1}>
                  {v === 'auto' ? t('themeAuto') : v === 'light' ? t('themeLight') : t('themeDark')}
                </T>
              </Tap>
            );
          })}
        </View>
      </View>
      <ActionRow
        icon="tag"
        label={t('colorLabels')}
        onPress={() => {
          app.updateSettings({ colorsOff: app.data.settings.colorsOff ? undefined : true });
          ui.setColor(null);
        }}
        right={
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <ThemedSwitch value={!app.data.settings.colorsOff} testID="switch-colors" />
          </View>
        }
        selected={!app.data.settings.colorsOff}
        testID="menu-colors"
      />
      <ActionRow
        icon="help"
        label={t('tourMenu')}
        onPress={() => {
          // 1.3: answers at once — a tick in the hand and the screen dims while the menu slides away
          // (it used to wait a third of a second with nothing on the screen).
          haptic('light');
          ui.openList('all');
          ui.startTour();
        }}
        testID="menu-tour"
      />
      {app.pro ? null : <ActionRow icon="infinity" label={t('proName')} note={`${activeCount(app.data)} / ${FREE_CARD_LIMIT}`} onPress={() => ui.openSheet({ name: 'pro', reason: 'info' })} testID="menu-pro" />}
      {/* Web stand only (never in the iPhone app): try the app with and without Pro. */}
      {testSwitchAvailable() ? (
        <ActionRow
          icon="infinity"
          label={app.pro ? t('testProOff') : t('testProOn')}
          note={t('testProNote')}
          onPress={() => {
            setTestPro(!app.pro);
            ui.toast(app.pro ? t('testProOffDone') : t('testProOnDone'));
          }}
          testID="menu-test-pro"
        />
      ) : null}
      <T style={styles.version} testID="version">
        {t('versionLabel', { v: version, b: build })}
      </T>
    </View>
  );
}

/** Menu → «Язык»: the device's language, or one of the 12, each written in its own words. */
export function LanguageSheet() {
  const ui = useUI();
  const app = useApp();
  const chosen = app.data.settings.lang;
  const options: [Lang | undefined, string][] = [[undefined, t('langDevice')], ...LANGS.map((l): [Lang, string] => [l, LANG_NAMES[l]])];
  return (
    <View>
      <SheetTitle title={t('language')} onClose={ui.closeSheet} closeLabel={t('close')} />
      {options.map(([value, label], i) => (
        <ActionRow
          key={value ?? 'device'}
          first={i === 0}
          label={label}
          selected={chosen === value}
          right={chosen === value ? <Icon name="check" size={19} weight="semibold" /> : <View style={{ width: 19 }} />}
          onPress={() => {
            app.updateSettings({ lang: value });
            ui.closeSheet();
          }}
          testID={`lang-${value ?? 'device'}`}
        />
      ))}
    </View>
  );
}

/** Swipe left → «Список»: move the task to a list (or a new one). */
export function MoveTaskSheet({ id }: { id: string }) {
  const ui = useUI();
  const app = useApp();
  const task = app.data.tasks.find((x) => x.id === id);
  if (!task) return null;
  const options = [{ id: '', name: t('noList') }, ...app.data.lists];
  return (
    <View>
      <SheetTitle title={t('list')} onClose={ui.closeSheet} closeLabel={t('close')} />
      {options.map((o, i) => (
        <ActionRow
          key={o.id || 'none'}
          first={i === 0}
          icon={o.id ? 'folder' : 'tasks'}
          label={o.name}
          selected={task.listId === o.id}
          right={task.listId === o.id ? <Icon name="check" size={19} weight="semibold" /> : <View style={{ width: 19 }} />}
          onPress={() => {
            app.updateTask(id, { listId: o.id });
            ui.closeAll();
            ui.toast(t('movedToList', { name: o.name }));
          }}
          testID={`move-${o.id || 'none'}`}
        />
      ))}
      <ActionRow icon="plus" label={t('newList')} onPress={() => ui.openSheet({ name: 'listForm', taskId: id, back: { name: 'moveTask', id } })} testID="move-new" />
    </View>
  );
}

export function PeriodSheet() {
  const ui = useUI();
  const lang = getLang();
  const options: [Period, string][] = [
    ['all', t('anyTime')],
    ['week', t('week')],
    ['month', t('month')],
  ];
  return (
    <View>
      <SheetTitle title={t('period')} onClose={ui.closeSheet} closeLabel={t('close')} />
      {options.map(([value, label], i) => (
        <ActionRow
          key={value}
          first={i === 0}
          icon={value === 'all' ? 'tasks' : 'calendar'}
          label={label}
          selected={ui.period === value}
          right={ui.period === value ? <Icon name="check" size={19} weight="semibold" /> : <View style={{ width: 19 }} />}
          onPress={() => {
            ui.setPeriod(value);
            ui.closeAll();
          }}
          testID={`period-${value}`}
        />
      ))}
      {ui.period !== 'all' ? (
        <>
          <View style={styles.range}>
            <IconButton icon="left" label={t('prevPeriod')} onPress={() => ui.setAnchor(shiftAnchor(ui.period, ui.anchor, -1))} testID="period-prev" />
            <T style={styles.rangeText} testID="period-range">
              {rangeText(ui.period, ui.anchor, lang)}
            </T>
            <IconButton icon="right" label={t('nextPeriod')} onPress={() => ui.setAnchor(shiftAnchor(ui.period, ui.anchor, 1))} testID="period-next" />
          </View>
          <Btn kind="quiet" title={t('currentPeriod')} onPress={() => ui.setAnchor(todayNoon())} testID="period-current" />
        </>
      ) : null}
    </View>
  );
}

export function ListFormSheet({ id, taskId }: { id?: string; taskId?: string }) {
  const ui = useUI();
  const app = useApp();
  const lang = getLang();
  // id 'all' = the main board: its own name instead of "Задачи" (e.g. "Задачи на неделю").
  const main = id === 'all';
  const list = id && !main ? app.data.lists.find((l) => l.id === id) : undefined;
  const [name, setName] = useState(main ? app.data.settings.allTitle ?? '' : list?.name ?? '');
  const submit = () => {
    const v = name.trim();
    if (main) {
      app.updateSettings({ allTitle: v || undefined });
      ui.closeAll();
      ui.toast(t('boardRenamed'));
      return;
    }
    if (!v) return;
    if (list) app.renameList(list.id, v);
    else {
      const made = app.addList(v);
      // Made from swipe → «Список»: the task goes into it.
      if (taskId) app.updateTask(taskId, { listId: made });
    }
    ui.closeAll();
    ui.toast(taskId && !list ? t('movedToList', { name: v }) : t(list ? 'listRenamed' : 'listCreated'));
  };
  return (
    <View>
      <SheetTitle title={main ? t('boardNameTitle') : list ? t('listNameTitle') : t('newList')} onClose={ui.closeSheet} closeLabel={t('close')} />
      <Field label={t('nameLabel')} value={name} onChangeText={setName} placeholder={main ? t('tasks') : t('listPlaceholder')} maxLength={50} autoFocus returnKeyType="done" onSubmitEditing={submit} testID="list-name" />
      {main ? <T style={styles.hint}>{t('boardNameHint')}</T> : null}
      <Btn title={list || main ? t('save') : t('create')} onPress={submit} disabled={!main && !name.trim()} testID="list-submit" />
      {main && app.data.settings.allTitle ? (
        <Btn
          kind="quiet"
          title={t('resetName', { name: t('tasks', undefined, lang) })}
          onPress={() => {
            app.updateSettings({ allTitle: undefined });
            ui.closeAll();
            ui.toast(t('boardRenamed'));
          }}
          style={{ marginTop: 6 }}
          testID="list-reset"
        />
      ) : null}
    </View>
  );
}

// 38 pt segments in a 44 pt strip (1.3): the finger gets the whole strip.
const SEG_SLOP = { top: 3, bottom: 3 };

const styles = StyleSheet.create({
  // «View: Grid | List» — like an action row, with a two-part switch on the right.
  viewRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 15, borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: C.line, paddingVertical: 10, paddingHorizontal: 6 },
  viewLabel: { flex: 1, fontSize: 16, color: C.ink },
  seg: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 12, padding: 3 },
  segBtn: { minHeight: 38, paddingHorizontal: 14, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segBtnTight: { paddingHorizontal: 11 },
  segOn: { backgroundColor: C.card, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  segText: { fontSize: 14, color: C.muted },
  segTextOn: { color: C.ink, fontWeight: '600' },
  version: { textAlign: 'center', fontSize: 11, color: C.faint, marginTop: 18 },
  // Small grey caption above a group of rows in the ☰ menu.
  section: { fontSize: 12, color: C.muted, marginTop: 22, marginBottom: 2, marginHorizontal: 6 },
  hint: { fontSize: 12, lineHeight: 17, color: C.muted, marginTop: -4, marginBottom: 14, marginHorizontal: 3 },
  // .menu-range{gap:8px;padding:15px 0 4px;margin-top:10px;border-top:1px solid var(--line)}  strong{font-size:14px;font-weight:500}
  range: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 15, paddingBottom: 4, marginTop: 10, borderTopWidth: 1, borderTopColor: C.line },
  rangeText: { flex: 1, textAlign: 'center', fontSize: 14, fontWeight: '500' },
});
