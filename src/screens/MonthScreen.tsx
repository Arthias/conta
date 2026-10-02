import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { monthStats } from '../data';
import { monthDays } from '../history';
import { I18n } from '../i18n';
import { Colors } from '../theme';
import { ListRow, ScreenHeader } from '../ui';

type Props = {
  c: Colors;
  i18n: I18n;
  month: string;
  today: string;
  entries: Record<string, number>;
  unit: string;
  onEditDay: (date: string) => void;
  onBack: () => void;
};

/** One past month: its total, then every day, each tappable to edit. */
export function MonthScreen({ c, i18n, month, today, entries, unit, onEditDay, onBack }: Props) {
  const { t } = i18n;
  const insets = useSafeAreaInsets();
  const stats = monthStats(entries, month);

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <ScreenHeader title={i18n.monthTitle(month)} backLabel={t.back} onBack={onBack} c={c} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.summary}>
          <Text style={[styles.total, { color: c.text }]}>{i18n.num(stats.total)}</Text>
          <Text style={[styles.label, { color: c.muted }]}>{unit}</Text>
          {stats.activeDays > 0 && (
            <Text style={[styles.small, { color: c.muted }]}>
              {t.activeDays(stats.activeDays, i18n.num(stats.averagePerActiveDay), unit)}
            </Text>
          )}
        </View>
        {monthDays(month, today).map((d) => {
          const v = entries[d];
          return (
            <ListRow
              key={d}
              label={i18n.dayLabel(d)}
              value={v ? i18n.num(v) : t.noEntry}
              muted={!v}
              onPress={() => onEditDay(d)}
              c={c}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20 },
  summary: { alignItems: 'center', paddingVertical: 24 },
  total: { fontSize: 56, fontWeight: '700', fontVariant: ['tabular-nums'] },
  label: { fontSize: 16 },
  small: { fontSize: 14, marginTop: 8, textAlign: 'center' },
});
