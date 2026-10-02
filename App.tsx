import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppState,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';

import {
  addToDay,
  ContaData,
  localDateKey,
  MAX_DAY,
  monthKeyOf,
  monthStats,
  parseAmount,
  round2,
  setDay,
  SOFT_MAX_DAY,
} from './src/data';
import { loadData, saveData } from './src/storage';

const fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function monthTitle(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

/** Today's local date, re-evaluated whenever the app comes back to the foreground. */
function useToday(): string {
  const [today, setToday] = useState(() => localDateKey(new Date()));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setToday(localDateKey(new Date()));
    });
    return () => sub.remove();
  }, []);
  return today;
}

export default function App() {
  const c = useColorScheme() === 'dark' ? dark : light;
  const today = useToday();

  const [data, setData] = useState<ContaData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [lastAdd, setLastAdd] = useState<{ date: string; amount: number } | null>(null);

  useEffect(() => {
    loadData().then((r) => (r.ok ? setData(r.data) : setLoadError(r.error)));
  }, []);

  const commit = useCallback(async (next: ContaData) => {
    try {
      await saveData(next);
      setData(next);
      return true;
    } catch (e) {
      Alert.alert('Not saved', `Could not save: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  }, []);

  const onAdd = useCallback(async () => {
    if (!data) return;
    const amount = parseAmount(input);
    if (amount == null) {
      setInputError('Enter a number, like 2.5 or 2,5');
      return;
    }
    if (amount === 0) {
      setInput('');
      return;
    }
    const newDay = round2((data.entries[today] ?? 0) + amount);
    if (newDay > MAX_DAY) {
      setInputError(`That would make today ${fmt.format(newDay)}, more than ${MAX_DAY}.`);
      return;
    }
    setInputError(null);

    const doAdd = async () => {
      if (await commit(addToDay(data, today, amount))) {
        setInput('');
        setLastAdd({ date: today, amount });
      }
    };

    if (newDay > SOFT_MAX_DAY) {
      Alert.alert('That is a lot', `Today would be ${fmt.format(newDay)} ${data.activity.unitLabel}. Add it?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add', onPress: doAdd },
      ]);
    } else {
      await doAdd();
    }
  }, [data, input, today, commit]);

  const onUndo = useCallback(async () => {
    if (!data || !lastAdd) return;
    const cur = data.entries[lastAdd.date] ?? 0;
    if (await commit(setDay(data, lastAdd.date, cur - lastAdd.amount))) setLastAdd(null);
  }, [data, lastAdd, commit]);

  const month = monthKeyOf(today);
  const stats = useMemo(() => (data ? monthStats(data.entries, month) : null), [data, month]);

  if (loadError) {
    // Never fall back to empty data here: saving over a document we could not
    // read would destroy it.
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <Text style={[styles.h2, { color: c.text }]}>Could not read saved data</Text>
        <Text style={{ color: c.muted, textAlign: 'center' }}>{loadError}</Text>
        <Text style={{ color: c.muted, textAlign: 'center', marginTop: 12 }}>
          Nothing has been changed. Please tell Bruno before using the app.
        </Text>
      </View>
    );
  }
  if (!data || !stats) return <View style={{ flex: 1, backgroundColor: c.bg }} />;

  const unit = data.activity.unitLabel;
  const todayValue = data.entries[today] ?? 0;

  return (
    <KeyboardAvoidingView style={[styles.screen, { backgroundColor: c.bg }]}>
      <StatusBar style="auto" />

      <View style={styles.summary}>
        <Text style={[styles.label, { color: c.muted }]}>{monthTitle(month)}</Text>
        <Text style={[styles.total, { color: c.text }]} accessibilityLabel={`Month total ${fmt.format(stats.total)} ${unit}`}>
          {fmt.format(stats.total)}
        </Text>
        <Text style={[styles.label, { color: c.muted }]}>{unit} this month</Text>
        {stats.activeDays > 0 && (
          <Text style={[styles.small, { color: c.muted }]}>
            {stats.activeDays} active {stats.activeDays === 1 ? 'day' : 'days'} ·{' '}
            {fmt.format(stats.averagePerActiveDay)} {unit} per active day
          </Text>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: c.card }]}>
        <Text style={[styles.label, { color: c.muted }]}>Today</Text>
        <Text style={[styles.today, { color: c.text }]}>
          {fmt.format(todayValue)} {unit}
        </Text>

        <View style={styles.row}>
          <TextInput
            style={[styles.input, { color: c.text, borderColor: inputError ? c.error : c.border }]}
            value={input}
            onChangeText={(t) => {
              setInput(t);
              setInputError(null);
            }}
            onSubmitEditing={onAdd}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={c.muted}
            accessibilityLabel={`${unit} to add to today`}
            returnKeyType="done"
          />
          <Pressable
            style={({ pressed }) => [styles.button, { backgroundColor: c.accent, opacity: pressed ? 0.7 : 1 }]}
            onPress={onAdd}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>Add</Text>
          </Pressable>
        </View>

        {inputError && <Text style={[styles.small, { color: c.error }]}>{inputError}</Text>}

        {lastAdd && (
          <Pressable onPress={onUndo} accessibilityRole="button" style={styles.undo}>
            <Text style={{ color: c.accent }}>
              Added {fmt.format(lastAdd.amount)} · Undo
            </Text>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const light = {
  bg: '#F6F5F2',
  card: '#FFFFFF',
  text: '#1A1A1A',
  muted: '#6B6B6B',
  border: '#D0CEC8',
  accent: '#1F6F8B',
  error: '#B3261E',
};
const dark: typeof light = {
  bg: '#121212',
  card: '#1E1E1E',
  text: '#F2F2F2',
  muted: '#A0A0A0',
  border: '#3A3A3A',
  accent: '#6CB8D4',
  error: '#F2B8B5',
};

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, paddingTop: 64, justifyContent: 'space-between' },
  center: { flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center' },
  summary: { alignItems: 'center', marginTop: 24 },
  label: { fontSize: 16 },
  total: { fontSize: 88, fontWeight: '700', fontVariant: ['tabular-nums'] },
  small: { fontSize: 14, marginTop: 8 },
  h2: { fontSize: 20, fontWeight: '600', marginBottom: 8 },
  card: { borderRadius: 16, padding: 20, marginBottom: 16 },
  today: { fontSize: 28, fontWeight: '600', marginBottom: 16, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 12 },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, fontSize: 24, height: 56 },
  button: { borderRadius: 12, paddingHorizontal: 28, justifyContent: 'center', height: 56 },
  buttonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '600' },
  undo: { marginTop: 12, paddingVertical: 4 },
});
