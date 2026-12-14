// The time row under the date ("Время: 14:30" or "Добавить время"), «Повтор» and «Напомнить»
// (1.2 step 5) and the two small buttons under the form: «Убрать дату», «Убрать время».
// Used by the task sheets and the editor.
import { Linking, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { getLang, t } from '../i18n';
import { defaultTime, REPEAT_LONG } from '../model/logic';
import { REMINDS, REPEATS, type Repeat } from '../model/types';
import { DEFAULT_NOTIFY, taskRemind } from '../model/reminders';
import { useApp } from '../state/AppState';
import { requestNotify } from '../notify/notify';
import { useNotifyStatus } from '../notify/useNotifyStatus';
import { OptionRow } from './ListPicker';
import { C } from '../theme/tokens';
import { TimeField } from './TimeField';
import { FormRow, T, Tap } from './ui';

export function TimeRow({ due, time, onChange, testID }: { due: string; time?: string; onChange: (v: string) => void; testID: string }) {
  return (
    <FormRow icon="clock" label={t('timeLabel')}>
      {time ? (
        <TimeField value={time} onChange={onChange} label={t('taskTime')} lang={getLang()} testID={testID} />
      ) : (
        <Tap scale onPress={() => onChange(defaultTime(due, new Date()))} style={s.add} accessibilityLabel={t('addTime')} testID={`${testID}-add`}>
          <T style={s.addText}>{t('addTime')}</T>
        </Tap>
      )}
    </FormRow>
  );
}

const REMIND_NAME = { 0: 'remindAt0', 10: 'remindAt10', 60: 'remindAt60', 1440: 'remindAt1440', [-1]: 'remindNone' } as const;

export function RepeatRow({ value, onChange, testID }: { value?: Repeat; onChange: (v: Repeat | undefined) => void; testID: string }) {
  const options = [{ id: '' as const, name: t('repeatNone'), key: 'none' }, ...REPEATS.map((r) => ({ id: r, name: t(REPEAT_LONG[r]) }))];
  return <OptionRow<Repeat | ''> icon="repeat" label={t('repeatLabel')} options={options} value={value ?? ''} onChange={(v) => onChange(v || undefined)} testID={testID} />;
}

/** Only for a task with a time. Unset = as the menu setting «At the task's time» says (on: at the time, as in 1.0). */
export function RemindRow({ value, onChange, testID }: { value?: number; onChange: (v: number) => void; testID: string }) {
  const app = useApp();
  const options = REMINDS.map((m) => ({ id: m as number, name: t(REMIND_NAME[m]), key: m < 0 ? 'none' : String(m) }));
  // Shows what will really happen (1.3): a task where nothing was chosen follows the menu setting.
  const shown = taskRemind({ remind: value }, app.data.settings.notify ?? DEFAULT_NOTIFY);
  const [status, setStatus] = useNotifyStatus();
  // 1.3 (Владислав искал переключатель в Настройках): right under the reminder — why it may not
  // come, and the one button that fixes it. Nothing when notifications are on.
  const hint = shown >= 0 && (status === 'undetermined' || status === 'denied') ? status : null;
  return (
    <View>
      <OptionRow<number> icon="bell" label={t('remindLabel')} options={options} value={shown} onChange={onChange} testID={testID} />
      {hint ? (
        <View style={s.hint} testID={`${testID}-hint`}>
          <T style={s.hintText}>{hint === 'denied' ? t('notifyDenied') : t('remindNeedsAllow')}</T>
          <Tap
            scale
            style={s.hintBtn}
            hitSlop={6}
            onPress={() => {
              if (hint === 'denied') {
                Linking.openSettings();
                return;
              }
              requestNotify().then((v) => {
                setStatus(v);
                if (!app.data.settings.notifyAsked) app.updateSettings({ notifyAsked: true });
              });
            }}
            accessibilityLabel={hint === 'denied' ? t('openSettings') : t('notifyAskYes')}
            testID={`${testID}-allow`}
          >
            <T style={s.hintBtnText}>{hint === 'denied' ? t('openSettings') : t('notifyAskYes')}</T>
          </Tap>
        </View>
      ) : null}
    </View>
  );
}

export function WhenChips({ time, onRemoveDate, onRemoveTime, testID, style }: { time?: string; onRemoveDate: () => void; onRemoveTime: () => void; testID: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.row, style]}>
      <Tap scale style={s.chip} onPress={onRemoveDate} testID={`${testID}-nodue`}>
        <T style={s.chipText}>{t('removeDate')}</T>
      </Tap>
      {time ? (
        <Tap scale style={s.chip} onPress={onRemoveTime} testID={`${testID}-notime`}>
          <T style={s.chipText}>{t('removeTime')}</T>
        </Tap>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  // Under «Напомнить», lined up with its label (icon 20 + gap 12 + padding 14).
  hint: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 46, paddingRight: 14, paddingBottom: 12, marginTop: -4 },
  hintText: { flex: 1, fontSize: 13, lineHeight: 18, color: C.muted },
  hintBtn: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: C.soft, borderRadius: 18 },
  hintBtnText: { fontSize: 13, fontWeight: '600', color: C.ink },
  add: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, backgroundColor: C.soft, borderRadius: 9 },
  addText: { fontSize: 14, color: C.muted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { backgroundColor: C.soft, borderRadius: 9, minHeight: 44, paddingVertical: 6, paddingHorizontal: 11, justifyContent: 'center' },
  chipText: { fontSize: 12 },
});
