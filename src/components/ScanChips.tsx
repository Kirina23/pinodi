// Under the photo in a task (1.2, №9): what the iPhone found on it, as two quiet chips —
// «Срок: 15 дек.» and «Сумма: 45,00 €». One tap puts it in; ignoring them is fine.
// Nothing found, the web stand, an old build: nothing is shown.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getLang, t } from '../i18n';
import { todayNoon, whenLabel } from '../model/logic';
import type { ScanSuggestion } from '../model/scan';
import type { Media } from '../model/types';
import { readPhoto } from '../scan/readPhoto';
import { haptic } from '../state/haptic';
import { C } from '../theme/tokens';
import { Icon } from './Icon';
import { T, Tap } from './ui';

export function ScanChips({ media, due, title, onDue, onAmount, testID }: { media: Media | null | undefined; due: string; title: string; onDue: (day: string, time?: string) => void; onAmount: (amount: string) => void; testID: string }) {
  const [found, setFound] = useState<ScanSuggestion | null>(null);
  const uri = media?.uri;
  useEffect(() => {
    let live = true;
    setFound(null);
    readPhoto(media, getLang()).then((f) => live && setFound(f));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri]);
  const lang = getLang();
  const dueChip = found?.due && found.due.day !== due ? found.due : null;
  const amount = found?.amount && !title.includes(found.amount) ? found.amount : null;
  if (!dueChip && !amount) return null;
  return (
    <View style={s.wrap} testID={testID}>
      <T style={s.label}>{t('scanFound')}</T>
      <View style={s.row}>
        {dueChip ? (
          <Tap
            scale
            style={s.chip}
            onPress={() => {
              haptic('select');
              onDue(dueChip.day, dueChip.time);
            }}
            testID={`${testID}-due`}
          >
            <Icon name="calendar" size={15} color={C.muted} />
            <T style={s.text}>{t('scanDue', { date: whenLabel({ due: dueChip.day, time: dueChip.time }, todayNoon(), lang) })}</T>
          </Tap>
        ) : null}
        {amount ? (
          <Tap
            scale
            style={s.chip}
            onPress={() => {
              haptic('select');
              onAmount(amount);
            }}
            testID={`${testID}-amount`}
          >
            <Icon name="plus" size={15} color={C.muted} />
            <T style={s.text}>{t('scanAmount', { amount })}</T>
          </Tap>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: -6, marginBottom: 16, gap: 7 },
  label: { fontSize: 12, color: C.muted, marginHorizontal: 3 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: C.soft, borderWidth: 1, borderColor: C.line },
  text: { fontSize: 14 },
});
