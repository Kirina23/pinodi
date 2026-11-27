// The time row under the date ("Время: 14:30" or "Добавить время") and the two small
// buttons under the form: «Убрать дату», «Убрать время». Used by the task sheets and the editor.
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { getLang, t } from '../i18n';
import { defaultTime } from '../model/logic';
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
