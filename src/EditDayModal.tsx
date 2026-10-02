import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { parseAmount } from './data';
import { I18n } from './i18n';
import { useColors } from './theme';

type Props = {
  /** The day being edited, or null when closed. */
  date: string | null;
  value: number;
  unit: string;
  i18n: I18n;
  /** Set the day to exactly this value; 0 clears it. */
  onSave: (date: string, value: number) => void;
  onClose: () => void;
};

export function EditDayModal({ date, value, unit, i18n, onSave, onClose }: Props) {
  const c = useColors();
  const { t } = i18n;
  const [text, setText] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (date) {
      setText(value ? i18n.num(value) : '');
      setError(false);
    }
  }, [date, value, i18n]);

  if (!date) return null;

  const save = () => {
    const v = text.trim() === '' ? 0 : parseAmount(text);
    if (v == null) {
      setError(true);
      return;
    }
    onSave(date, v);
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={[styles.scrim, { backgroundColor: c.scrim }]} onPress={onClose}>
        {/* Swallow presses inside the card so they do not close the dialog. */}
        <Pressable style={[styles.card, { backgroundColor: c.card }]} onPress={() => {}}>
          <Text style={[styles.title, { color: c.text }]}>{i18n.longDate(date)}</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { color: c.text, borderColor: error ? c.error : c.border }]}
              value={text}
              onChangeText={(s) => {
                setText(s);
                setError(false);
              }}
              onSubmitEditing={save}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={c.muted}
              selectTextOnFocus
              autoFocus
              accessibilityLabel={`${i18n.longDate(date)}, ${unit}`}
            />
            <Text style={[styles.unit, { color: c.muted }]}>{unit}</Text>
          </View>
          {error && <Text style={{ color: c.error, marginTop: 8 }}>{t.invalidAmount}</Text>}

          <View style={styles.actions}>
            <Pressable onPress={() => onSave(date, 0)} style={styles.action} accessibilityRole="button">
              <Text style={{ color: c.error, fontSize: 16 }}>{t.clear}</Text>
            </Pressable>
            <View style={{ flex: 1 }} />
            <Pressable onPress={onClose} style={styles.action} accessibilityRole="button">
              <Text style={{ color: c.muted, fontSize: 16 }}>{t.cancel}</Text>
            </Pressable>
            <Pressable onPress={save} style={styles.action} accessibilityRole="button">
              <Text style={{ color: c.accent, fontSize: 16, fontWeight: '600' }}>{t.save}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // Sits in the upper part of the screen so the keyboard never covers it.
  scrim: { flex: 1, paddingHorizontal: 24, paddingTop: '25%' },
  card: { borderRadius: 16, padding: 20 },
  title: { fontSize: 18, fontWeight: '600', marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, fontSize: 24, height: 56 },
  unit: { fontSize: 16 },
  actions: { flexDirection: 'row', marginTop: 20, alignItems: 'center' },
  action: { paddingVertical: 8, paddingHorizontal: 12 },
});
