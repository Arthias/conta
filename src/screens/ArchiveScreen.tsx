import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { archiveYears } from '../history';
import { I18n } from '../i18n';
import { Colors } from '../theme';
import { ListRow, ScreenHeader, SectionHeader } from '../ui';

type Props = {
  c: Colors;
  i18n: I18n;
  today: string;
  entries: Record<string, number>;
  unit: string;
  onOpenMonth: (month: string) => void;
  onBack: () => void;
};

/**
 * Every past month, oldest at the top. Opens scrolled to the bottom (last
 * month), continuing the "pull down to go back in time" direction of the home
 * screen, and slides in from above as if pulled down.
 */
export function ArchiveScreen({ c, i18n, today, entries, unit, onOpenMonth, onBack }: Props) {
  const { t } = i18n;
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [positioned, setPositioned] = useState(false);
  const slide = useRef(new Animated.Value(-Dimensions.get('window').height)).current;

  useEffect(() => {
    Animated.timing(slide, { toValue: 0, duration: 250, useNativeDriver: true }).start();
  }, [slide]);

  const years = archiveYears(entries, today);

  return (
    <Animated.View style={[styles.flex, { backgroundColor: c.bg, transform: [{ translateY: slide }] }]}>
      <ScreenHeader title={t.pastMonths} backLabel={t.back} onBack={onBack} c={c} />
      <ScrollView
        ref={scrollRef}
        style={{ opacity: positioned ? 1 : 0 }}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        onContentSizeChange={() => {
          if (!positioned) {
            scrollRef.current?.scrollToEnd({ animated: false });
            setPositioned(true);
          }
        }}
      >
        {years.map((y) => (
          <View key={y.year}>
            <SectionHeader label={String(y.year)} value={`${i18n.num(y.total)} ${unit}`} c={c} />
            {y.months.map((m) => (
              <ListRow
                key={m.month}
                label={i18n.monthName(m.month)}
                value={m.total ? i18n.num(m.total) : t.noEntry}
                muted={!m.total}
                onPress={() => onOpenMonth(m.month)}
                c={c}
              />
            ))}
          </View>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20 },
});
