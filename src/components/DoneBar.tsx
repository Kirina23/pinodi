// An open task that is already done: two clear buttons in words, right at the top —
// «Вернуть в задачи» and «Удалить» (Liza: deleting a done task was hard to find, and taking the tick
// off did not feel like «returning» it).
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { C } from '../theme/tokens';
import { Icon } from './Icon';
import { T, Tap } from './ui';

export function DoneBar({ onRestore, onDelete, testID = 'done-bar' }: { onRestore: () => void; onDelete: () => void; testID?: string }) {
  return (
    <View style={styles.bar} testID={testID}>
      <View style={styles.label}>
        <Icon name="done" size={18} color={C.muted} />
        <T style={styles.labelText}>{t('taskIsDone')}</T>
      </View>
      <View style={styles.buttons}>
        <Tap style={[styles.btn, styles.restore]} onPress={onRestore} accessibilityLabel={t('restoreToTasks')} testID={`${testID}-restore`} scale>
          <T style={styles.restoreText}>{t('restoreToTasks')}</T>
        </Tap>
        <Tap style={[styles.btn, styles.delete]} onPress={onDelete} accessibilityLabel={t('deleteTask')} testID={`${testID}-delete`} scale>
          <T style={styles.deleteText}>{t('deleteShort')}</T>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: C.soft, borderRadius: 16, padding: 12, gap: 10, marginBottom: 14 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  labelText: { fontSize: 13, color: C.muted },
  buttons: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  restore: { backgroundColor: C.ink },
  restoreText: { color: C.bg, fontSize: 15, fontWeight: '600' },
  delete: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  deleteText: { color: C.danger, fontSize: 15, fontWeight: '600' },
});
