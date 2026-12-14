// The top bar of an open task — the same in the photo task and the text card (1.3):
//   ◯ Выполнить            [share] [⋯ or trash]  [Готово]
// «Готово» closes the task; what was typed is already saved (it saves itself), so the word says so
// without an extra tap (Владислав took the bare circle for «save» and the task went to «Done»).
// The circle always carries its word: «Выполнить», or «Вернуть» on a completed task.
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { C } from '../theme/tokens';
import { Icon } from './Icon';
import { T, Tap } from './ui';

export function TaskSheetBar({
  done,
  pending,
  onToggle,
  onFinish,
  children,
  testID,
}: {
  /** shown state of the task (already flipped while it is leaving) */
  done: boolean;
  /** the task is on its way to «Done» / back: the circle waits */
  pending: boolean;
  onToggle: () => void;
  onFinish: () => void;
  /** the round buttons between the circle and «Готово» */
  children?: React.ReactNode;
  testID: string;
}) {
  return (
    <View style={styles.bar}>
      <Tap
        scale
        style={styles.check}
        disabled={pending}
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={done ? t('restoreTask') : t('completeTask')}
        testID={`${testID}-check`}
      >
        <View style={[styles.ring, done && styles.ringDone]}>{done ? <Icon name="check" size={19} color={C.bg} weight="bold" bounceKey={pending ? 1 : undefined} /> : null}</View>
        <T style={styles.checkText} numberOfLines={2} testID={`${testID}-check-label`}>
          {done ? t('ctxRestore') : t('ctxComplete')}
        </T>
      </Tap>
      <View style={styles.right}>
        {children}
        <Tap onPress={onFinish} style={styles.doneBtn} accessibilityLabel={t('finish')} accessibilityHint={t('savedAuto')} testID={`${testID}-done`} scale>
          <T style={styles.doneText} numberOfLines={1}>
            {t('finish')}
          </T>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  check: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: -7, paddingLeft: 7, paddingRight: 4, flexShrink: 1 },
  checkText: { fontSize: 16, color: C.ink, flexShrink: 1 },
  ring: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  ringDone: { backgroundColor: C.ink },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  doneBtn: { backgroundColor: C.ink, paddingVertical: 10, paddingHorizontal: 15, borderRadius: 22, minHeight: 44, justifyContent: 'center' },
  doneText: { color: C.bg, fontSize: 13, fontWeight: '600' },
});
