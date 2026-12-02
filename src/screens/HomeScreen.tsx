import { useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MonthStats } from '../data';
import { monthDays } from '../history';
import { I18n } from '../i18n';
import { Colors } from '../theme';
import { ListRow, useKeyboardHeight } from '../ui';

type Props = {
  c: Colors;
  i18n: I18n;
  today: string;
  month: string;
  stats: MonthStats;
  entries: Record<string, number>;
  unit: string;
  input: string;
  inputError: boolean;
  lastAdd: { amount: number } | null;
  onChangeInput: (s: string) => void;
  onAdd: () => void;
  onUndo: () => void;
  onEditDay: (date: string) => void;
  onOpenArchive: () => void;
};

/**
 * Top to bottom:
 *   month header with the month total (fixed)
 *   this month's earlier days (scrolls; opens at the bottom, so yesterday is
 *     nearest; pulling down at the top opens the past-months screen)
 *   "Today: Friday 2" and the entry card (fixed, lifted above the keyboard)
 *
 * There is deliberately no big number in the middle: a lone large total read
 * as "today" to the user. The month total lives in the header, labelled.
 */
export function HomeScreen(p: Props) {
  const { c, i18n } = p;
  const { t } = i18n;
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const scrollRef = useRef<ScrollView>(null);
  const [positioned, setPositioned] = useState(false);

  const days = monthDays(p.month, p.today);

  // The list shrinks when the keyboard opens; keep the latest days in view.
  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: false });
  }, [keyboard]);

  return (
    <View style={styles.flex}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.headerText, { color: c.text }]}>{i18n.monthTitle(p.month)}</Text>
          <Text style={[styles.headerText, styles.num, { color: c.text }]}>
            {i18n.num(p.stats.total)} {p.unit}
          </Text>
        </View>
        {p.stats.activeDays > 0 && (
          <Text style={[styles.small, { color: c.muted }]}>
            {t.activeDays(p.stats.activeDays, i18n.num(p.stats.averagePerActiveDay), p.unit)}
          </Text>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        style={[styles.flex, { opacity: positioned ? 1 : 0 }]}
        contentContainerStyle={styles.list}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        // Hidden only until the first scroll to the bottom. Never hide it again:
        // when every row fits on screen, a new day does not change the content
        // size, this never fires, and the list stayed invisible until restart.
        // Rows only change size when a day is added, so always re-anchor.
        onContentSizeChange={() => {
          scrollRef.current?.scrollToEnd({ animated: false });
          setPositioned(true);
        }}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={p.onOpenArchive}
            colors={[c.accent]}
            progressBackgroundColor={c.card}
          />
        }
      >
        <Text style={[styles.hint, { color: c.muted }]}>↓ {t.pullForPastMonths}</Text>
        {days.map((d) => {
          const v = p.entries[d];
          return (
            <ListRow
              key={d}
              label={i18n.dayLabel(d)}
              value={v ? i18n.num(v) : t.noEntry}
              muted={!v}
              onPress={() => p.onEditDay(d)}
              c={c}
            />
          );
        })}
      </ScrollView>

      {/* Keyboard height is measured above the navigation bar. The extra 24
          lifts the card off the bottom edge when the keyboard is closed. */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + (keyboard > 0 ? keyboard + 8 : 24) }]}>
        <Text style={[styles.todayIs, { color: c.text }]}>{t.todayIs(i18n.dayLabel(p.today))}</Text>

        <View style={[styles.card, { backgroundColor: c.card }]}>
          <Pressable onPress={() => p.onEditDay(p.today)} accessibilityRole="button" style={styles.totalRow}>
            <Text style={[styles.total, { color: c.text }]}>
              {t.total}: {i18n.num(p.entries[p.today] ?? 0)} {p.unit}
            </Text>
            <Text style={{ color: c.accent, fontSize: 16 }}>{t.edit}</Text>
          </Pressable>

          <View style={styles.row}>
            <TextInput
              style={[styles.input, { color: c.text, borderColor: p.inputError ? c.error : c.border }]}
              value={p.input}
              onChangeText={p.onChangeInput}
              onSubmitEditing={p.onAdd}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={c.muted}
              accessibilityLabel={t.amountToAdd(p.unit)}
              returnKeyType="done"
            />
            <Pressable
              style={({ pressed }) => [styles.button, { backgroundColor: c.accent, opacity: pressed ? 0.7 : 1 }]}
              onPress={p.onAdd}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>{t.add}</Text>
            </Pressable>
          </View>

          {p.inputError && <Text style={[styles.small, { color: c.error }]}>{t.invalidAmount}</Text>}

          {p.lastAdd && (
            <Pressable onPress={p.onUndo} accessibilityRole="button" style={styles.undo}>
              <Text style={{ color: c.accent }}>
                {t.added(i18n.num(p.lastAdd.amount))} · {t.undo}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  num: { fontVariant: ['tabular-nums'] },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  headerText: { fontSize: 22, fontWeight: '700' },
  small: { fontSize: 14, marginTop: 6 },
  list: { paddingHorizontal: 20, flexGrow: 1, justifyContent: 'flex-end' },
  hint: { fontSize: 14, textAlign: 'center', paddingVertical: 12 },
  bottom: { paddingHorizontal: 20, paddingTop: 12 },
  todayIs: { fontSize: 22, fontWeight: '600', textAlign: 'center', marginBottom: 12 },
  card: { borderRadius: 16, padding: 20 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  total: { fontSize: 24, fontWeight: '600', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 12 },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, fontSize: 24, height: 56 },
  button: { borderRadius: 12, paddingHorizontal: 28, justifyContent: 'center', height: 56 },
  buttonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '600' },
  undo: { marginTop: 12, paddingVertical: 4 },
});
