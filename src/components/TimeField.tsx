// Web stand: looks like the iOS compact time button ("14:30"), with a real
// <input type="time"> laid over it so it can be changed.
import { createElement } from 'react';
import { View } from 'react-native';
import { isLang } from '../i18n/langs';
import { timeLabel } from '../model/logic';
import { C } from '../theme/tokens';
import { T } from './ui';

export function TimeField({ value, onChange, label, lang, testID }: { value: string; onChange: (v: string) => void; label: string; lang: string; testID?: string }) {
  return (
    <View testID={testID} style={{ position: 'relative', backgroundColor: 'rgba(118,118,128,0.12)', borderRadius: 7, paddingHorizontal: 11, minHeight: 34, justifyContent: 'center' }}>
      <T style={{ fontSize: 16, color: C.ink }}>{timeLabel(value, isLang(lang) ? lang : 'en')}</T>
      {createElement('input', {
        type: 'time',
        step: 300,
        value,
        'aria-label': label,
        'data-testid': testID ? `${testID}-input` : undefined,
        onChange: (e: { target: { value: string } }) => e.target.value && onChange(e.target.value.slice(0, 5)),
        style: { position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', border: 0, cursor: 'pointer' },
      })}
    </View>
  );
}
