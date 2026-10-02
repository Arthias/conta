import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, AppState, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { addToDay, ContaData, localDateKey, monthKeyOf, monthStats, parseAmount, setDay } from './src/data';
import { EditDayModal } from './src/EditDayModal';
import { useI18n } from './src/i18n';
import { ArchiveScreen } from './src/screens/ArchiveScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { MonthScreen } from './src/screens/MonthScreen';
import { loadData, saveData } from './src/storage';
import { useColors } from './src/theme';
import { useBackHandler } from './src/ui';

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

type Screen = { name: 'home' } | { name: 'archive' } | { name: 'month'; month: string };

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const c = useColors();
  const i18n = useI18n();
  const { t } = i18n;
  const insets = useSafeAreaInsets();
  const today = useToday();

  const [data, setData] = useState<ContaData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState(false);
  const [lastAdd, setLastAdd] = useState<{ date: string; amount: number } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  // A past month already confirmed for editing during this visit to it.
  const [confirmedMonth, setConfirmedMonth] = useState<string | null>(null);

  useEffect(() => {
    loadData().then((r) => (r.ok ? setData(r.data) : setLoadError(r.error)));
  }, []);

  const go = useCallback((s: Screen) => {
    setConfirmedMonth(null);
    setScreen(s);
  }, []);

  useBackHandler(
    useCallback(() => {
      if (editing) return false; // the modal handles its own back press
      if (screen.name === 'month') go({ name: 'archive' });
      else if (screen.name === 'archive') go({ name: 'home' });
      else return false;
      return true;
    }, [screen, editing, go]),
  );

  const commit = useCallback(
    async (next: ContaData) => {
      try {
        await saveData(next);
        setData(next);
        return true;
      } catch (e) {
        Alert.alert(t.notSavedTitle, t.notSavedBody(e instanceof Error ? e.message : String(e)));
        return false;
      }
    },
    [t],
  );

  const onAdd = useCallback(async () => {
    if (!data) return;
    const amount = parseAmount(input);
    if (amount == null) {
      setInputError(true);
      return;
    }
    setInputError(false);
    if (amount === 0) {
      setInput('');
      return;
    }
    if (await commit(addToDay(data, today, amount))) {
      setInput('');
      setLastAdd({ date: today, amount });
    }
  }, [data, input, today, commit]);

  const onUndo = useCallback(async () => {
    if (!data || !lastAdd) return;
    const cur = data.entries[lastAdd.date] ?? 0;
    if (await commit(setDay(data, lastAdd.date, cur - lastAdd.amount))) setLastAdd(null);
  }, [data, lastAdd, commit]);

  const month = monthKeyOf(today);

  const onSaveDay = useCallback(
    (date: string, value: number) => {
      if (!data) return;
      const write = async () => {
        if (await commit(setDay(data, date, value))) {
          setEditing(null);
          // The undo target no longer means what it says.
          if (lastAdd?.date === date) setLastAdd(null);
        }
      };
      // PLAN.md §3.5: no lock on past months, just a confirmation — asked once
      // per visit to a month, not for every day in it.
      const dayMonth = monthKeyOf(date);
      if (dayMonth !== month && dayMonth !== confirmedMonth) {
        Alert.alert(t.pastMonthTitle, t.pastMonthBody(i18n.monthTitle(dayMonth)), [
          { text: t.cancel, style: 'cancel' },
          {
            text: t.save,
            onPress: () => {
              setConfirmedMonth(dayMonth);
              write();
            },
          },
        ]);
      } else {
        write();
      }
    },
    [data, commit, month, confirmedMonth, lastAdd, t, i18n],
  );

  const stats = useMemo(() => (data ? monthStats(data.entries, month) : null), [data, month]);

  if (loadError) {
    // Never fall back to empty data here: saving over a document we could not
    // read would destroy it.
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <Text style={[styles.h2, { color: c.text }]}>{t.loadErrorTitle}</Text>
        <Text style={{ color: c.muted, textAlign: 'center' }}>{loadError}</Text>
        <Text style={{ color: c.muted, textAlign: 'center', marginTop: 12 }}>{t.loadErrorBody}</Text>
      </View>
    );
  }
  if (!data || !stats) return <View style={{ flex: 1, backgroundColor: c.bg }} />;

  const unit = data.activity.unitLabel || t.defaultUnit;
  const common = { c, i18n, today, entries: data.entries, unit };

  return (
    <View style={[styles.screen, { backgroundColor: c.bg, paddingTop: insets.top }]}>
      <StatusBar style="auto" />

      {screen.name === 'home' && (
        <HomeScreen
          {...common}
          month={month}
          stats={stats}
          input={input}
          inputError={inputError}
          lastAdd={lastAdd}
          onChangeInput={(s) => {
            setInput(s);
            setInputError(false);
          }}
          onAdd={onAdd}
          onUndo={onUndo}
          onEditDay={setEditing}
          onOpenArchive={() => go({ name: 'archive' })}
        />
      )}
      {screen.name === 'archive' && (
        <ArchiveScreen
          {...common}
          onOpenMonth={(m) => go({ name: 'month', month: m })}
          onBack={() => go({ name: 'home' })}
        />
      )}
      {screen.name === 'month' && (
        <MonthScreen
          {...common}
          month={screen.month}
          onEditDay={setEditing}
          onBack={() => go({ name: 'archive' })}
        />
      )}

      <EditDayModal
        date={editing}
        value={editing ? (data.entries[editing] ?? 0) : 0}
        unit={unit}
        i18n={i18n}
        onSave={onSaveDay}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center' },
  h2: { fontSize: 20, fontWeight: '600', marginBottom: 8 },
});
