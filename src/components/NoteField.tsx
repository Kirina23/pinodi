// The task's note as a field that looks like one (1.3, Владислав: «принял поле за служебный текст»):
// a small «Заметка» label and a light box, like the rows under it. A tap anywhere in the box starts
// typing; the box grows with the text (the sheet scrolls, the box never does).
import { useRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { t } from '../i18n';
import { C } from '../theme/tokens';
import { T, useGrow } from './ui';

export function NoteField({ value, onChange, testID }: { value: string; onChange: (v: string) => void; testID: string }) {
  const grow = useGrow(48);
  const input = useRef<TextInputInstance>(null);
  return (
    <View style={styles.wrap}>
      <T style={styles.label} testID={`${testID}-label`}>
        {t('noteHeading')}
      </T>
      {/* The whole box is the field: a tap on its padding focuses the text too. */}
      <View style={styles.box} onStartShouldSetResponder={() => true} onResponderRelease={() => input.current?.focus()}>
        <TextInput
          ref={input}
          value={value}
          onChangeText={onChange}
          multiline
          scrollEnabled={false}
          maxLength={3000}
          placeholder={t('noteOptional')}
          placeholderTextColor={C.placeholder}
          onContentSizeChange={grow.onContentSizeChange}
          style={[styles.input, grow.style]}
          accessibilityLabel={t('noteLabel')}
          maxFontSizeMultiplier={1.4}
          testID={testID}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 14 },
  label: { fontSize: 12, lineHeight: 16, color: C.muted, marginBottom: 6, marginLeft: 2 },
  // Same family as .form-rows: card colour, hairline, 16 pt corners.
  box: { borderWidth: 1, borderColor: C.line, borderRadius: 16, backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 8 },
  input: { fontSize: 15, lineHeight: 24, color: C.ink, paddingVertical: 4, paddingHorizontal: 0, textAlignVertical: 'top', ...({ outlineStyle: 'none' } as object) },
});
