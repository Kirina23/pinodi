// iPhone: Apple's compact date picker (the grey date button that opens a calendar).
import { isLang, LOCALE_TAG } from '../i18n/langs';
import DateTimePicker from '@react-native-community/datetimepicker';
import { iso, parseISO } from '../i18n/format';
import { PALETTE, useScheme } from '../theme/tokens';

export function DateField({ value, onChange, label, lang, testID }: { value: string; onChange: (v: string) => void; label: string; lang: string; testID?: string }) {
  const scheme = useScheme();
  return (
    <DateTimePicker
      testID={testID}
      accessibilityLabel={label}
      value={value ? parseISO(value) : new Date()}
      mode="date"
      display="compact"
      locale={LOCALE_TAG[isLang(lang) ? lang : 'en']}
      accentColor={PALETTE[scheme].ink}
      themeVariant={scheme}
      onValueChange={(_e, d) => {
        if (d) onChange(iso(d));
      }}
    />
  );
}
