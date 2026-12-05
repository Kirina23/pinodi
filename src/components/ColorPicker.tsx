// Colour label of a task (1.2 step 4, table №3): «no colour» and six colours, like Finder tags.
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import type { StringKey } from '../i18n/strings';
import { TAG_COLORS, TAG_HEX, type TagColor } from '../model/types';
import { C } from '../theme/tokens';
import { FormRow, Tap } from './ui';

export const COLOR_NAME: Record<TagColor, StringKey> = { red: 'colorRed', orange: 'colorOrange', yellow: 'colorYellow', green: 'colorGreen', blue: 'colorBlue', purple: 'colorPurple' };

export function ColorRow({ value, onChange, testID }: { value: TagColor | undefined; onChange: (c: TagColor | undefined) => void; testID: string }) {
  return (
    <FormRow icon="tag" label={t('tagColor')}>
      <View style={styles.dots} accessibilityRole="radiogroup">
        <Tap style={styles.hit} onPress={() => onChange(undefined)} accessibilityRole="radio" accessibilityState={{ checked: !value }} aria-checked={!value} accessibilityLabel={t('tagNone')} testID={`${testID}-none`}>
          <View style={[styles.dot, styles.none, !value && styles.on]}>
            <View style={styles.slash} />
          </View>
        </Tap>
        {TAG_COLORS.map((c) => (
          <Tap key={c} style={styles.hit} onPress={() => onChange(c)} accessibilityRole="radio" accessibilityState={{ checked: value === c }} aria-checked={value === c} accessibilityLabel={t(COLOR_NAME[c])} testID={`${testID}-${c}`}>
            <View style={[styles.dot, { backgroundColor: TAG_HEX[c] }, value === c && styles.on]} />
          </Tap>
        ))}
      </View>
    </FormRow>
  );
}

/** The small label dot on a card or a list row. */
export function TagDot({ color, size = 10, ring, testID }: { color: TagColor; size?: number; ring?: boolean; testID?: string }) {
  return <View testID={testID} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: TAG_HEX[color], borderWidth: ring ? 1.5 : 0, borderColor: '#ffffff' }} accessibilityLabel={t(COLOR_NAME[color])} />;
}

const styles = StyleSheet.create({
  dots: { flexShrink: 0, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 2 },
  hit: { width: 30, height: 36, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 22, height: 22, borderRadius: 11 },
  none: { borderWidth: 1.5, borderColor: C.faint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  slash: { width: 26, height: 1.5, backgroundColor: C.faint, transform: [{ rotate: '-45deg' }] },
  // The chosen one: a ring around it in the text colour (works in light and dark).
  on: { borderWidth: 2.5, borderColor: C.ink },
});
