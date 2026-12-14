// "Список" row (and the other choice rows: «Повтор», «Напомнить»): shows the chosen value; tapping
// opens the choices right below (iOS-Settings style) instead of the web <select>.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import type { TaskList } from '../model/types';
import { C } from '../theme/tokens';
import { Icon, type IconName } from './Icon';
import { T, Tap } from './ui';
import { haptic } from '../state/haptic';

export function ListPicker({ lists, value, onChange, label, testID }: { lists: TaskList[]; value: string; onChange: (id: string) => void; label: string; testID?: string }) {
  const options = [{ id: '', name: t('noList') }, ...lists];
  return <OptionRow icon="folder" label={t('list')} a11y={label} options={options} value={value} onChange={onChange} testID={testID} />;
}

/** A form row with a value on the right; tapping lists the choices right below. Option test ids: `<testID>-opt-<key>`. */
export function OptionRow<V extends string | number>({ icon, label, a11y, options, value, onChange, testID }: { icon: IconName; label: string; a11y?: string; options: { id: V; name: string; key?: string }[]; value: V; onChange: (v: V) => void; testID?: string }) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === value)?.name ?? options[0]?.name ?? '';
  return (
    <View>
      <View style={styles.row}>
        <Icon name={icon} size={20} />
        <T style={styles.label}>{label}</T>
        <Tap highlight onPress={() => setOpen((o) => !o)} style={styles.value} accessibilityLabel={`${a11y ?? label}: ${current}`} accessibilityState={{ expanded: open }} testID={testID}>
          <T style={styles.valueText} numberOfLines={1}>
            {current}
          </T>
          <Icon name={open ? 'down' : 'right'} size={12} color={C.muted} weight="semibold" />
        </Tap>
      </View>
      {open
        ? options.map((o) => {
            const key = o.key ?? (String(o.id) || 'none');
            const on = o.id === value;
            return (
              <Tap
                highlight
                key={key}
                style={styles.option}
                onPress={() => {
                  if (!on) haptic('select');
                  onChange(o.id);
                  setOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                aria-checked={on}
                testID={`${testID}-opt-${key}`}
              >
                <T style={[styles.optionText, on && { fontWeight: '600' }]} numberOfLines={1}>
                  {o.name}
                </T>
                {on ? <Icon name="check" size={17} weight="semibold" /> : null}
              </Tap>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 5, paddingHorizontal: 14, minHeight: 55 },
  label: { fontSize: 14, flex: 1 },
  value: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, maxWidth: 200, paddingLeft: 10 },
  valueText: { fontSize: 14, flexShrink: 1 },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 46, paddingLeft: 46, paddingRight: 16, borderTopWidth: 1, borderTopColor: C.line },
  optionText: { fontSize: 15, flex: 1 },
});
