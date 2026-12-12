// «Pinodi Pro» at the top of the menu once Pro is bought (1.3, Лиза: «убери Pro из шапки, вставь в
// меню»). The same warm paper and gold hairline as before, now as a calm card: the name in the
// app's serif, «Pro» in the same serif in gold (no italics, Лиза), and one line that says what a tap does.
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { C, usePalette } from '../theme/tokens';
import { Icon } from './Icon';
import { T, Tap, serif } from './ui';

export function ProCard({ onPress }: { onPress: () => void }) {
  const pal = usePalette();
  return (
    <Tap onPress={onPress} scale accessibilityRole="button" accessibilityLabel={`${t('proBadgeLabel')}. ${t('manageSub')}`} testID="menu-pro-card">
      <LinearGradient colors={[pal.proBgA, pal.proBgB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.text}>
          <T style={[serif, styles.name]} numberOfLines={1}>
            Pinodi <T style={[serif, styles.pro]}>Pro</T>
          </T>
          <T style={styles.sub} numberOfLines={1}>
            {t('manageSub')}
          </T>
        </View>
        <Icon name="right" size={14} color={C.proInk} weight="semibold" />
      </LinearGradient>
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: C.proLine, marginTop: 4, marginBottom: 14 },
  text: { flex: 1, gap: 2 },
  name: { fontSize: 21, color: C.ink, letterSpacing: -0.3 },
  pro: { color: C.proInk },
  sub: { fontSize: 13, color: C.proInk },
});
