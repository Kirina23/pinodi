// The time row under the date ("Время: 14:30" or "Добавить время"), «Повтор» and «Напомнить»
// (1.2 step 5) and the two small buttons under the form: «Убрать дату», «Убрать время».
// Used by the task sheets and the editor.
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { getLang, t } from '../i18n';
import { defaultTime, REPEAT_LONG } from '../model/logic';
import { REMINDS, REPEATS, type Repeat } from '../model/types';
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
        <Tap onPress={() => onChange(defaultTime(due, new Date()))} style={s.add} accessibilityLabel={t('addTime')} testID={`${testID}-add`}>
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

/** Only for a task with a time. Unset = at the time (as in 1.0). */
export function RemindRow({ value, onChange, testID }: { value?: number; onChange: (v: number) => void; testID: string }) {
  const options = REMINDS.map((m) => ({ id: m as number, name: t(REMIND_NAME[m]), key: m < 0 ? 'none' : String(m) }));
  return <OptionRow<number> icon="bell" label={t('remindLabel')} options={options} value={value ?? 0} onChange={onChange} testID={testID} />;
}

export function WhenChips({ time, onRemoveDate, onRemoveTime, testID, style }: { time?: string; onRemoveDate: () => void; onRemoveTime: () => void; testID: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.row, style]}>
      <Tap style={s.chip} onPress={onRemoveDate} testID={`${testID}-nodue`}>
        <T style={s.chipText}>{t('removeDate')}</T>
      </Tap>
      {time ? (
        <Tap style={s.chip} onPress={onRemoveTime} testID={`${testID}-notime`}>
          <T style={s.chipText}>{t('removeTime')}</T>
        </Tap>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  add: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, backgroundColor: C.soft, borderRadius: 9 },
  addText: { fontSize: 14, color: C.muted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { backgroundColor: C.soft, borderRadius: 9, minHeight: 44, paddingVertical: 6, paddingHorizontal: 11, justifyContent: 'center' },
  chipText: { fontSize: 12 },
});
