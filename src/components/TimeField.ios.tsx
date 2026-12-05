// iPhone: Apple's compact time picker (the grey "14:30" button), in steps of 5 minutes.
import { isLang, LOCALE_TAG } from '../i18n/langs';
import DateTimePicker from '@react-native-community/datetimepicker';
import { PALETTE, useScheme } from '../theme/tokens';

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function TimeField({ value, onChange, label, lang, testID }: { value: string; onChange: (v: string) => void; label: string; lang: string; testID?: string }) {
  const scheme = useScheme();
  const [h, m] = value.split(':').map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return (
    <DateTimePicker
      testID={testID}
      accessibilityLabel={label}
      value={d}
      mode="time"
      display="compact"
      minuteInterval={5}
      locale={LOCALE_TAG[isLang(lang) ? lang : 'en']}
      accentColor={PALETTE[scheme].ink}
      themeVariant={scheme}
      onValueChange={(_e, next) => {
        if (next) onChange(hhmm(next));
      }}
    />
  );
}
