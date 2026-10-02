import { useEffect, useState } from 'react';
import { BackHandler, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from './theme';

/**
 * Height of the on-screen keyboard above the navigation bar, 0 when hidden.
 * Android 15+ is always edge-to-edge, so the window does not resize for the
 * keyboard; screens move their own content out of its way.
 */
export function useKeyboardHeight(): number {
  const [h, setH] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setH(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setH(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return h;
}

/** Android back button. Return true from the handler to consume it. */
export function useBackHandler(handler: () => boolean) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handler);
    return () => sub.remove();
  }, [handler]);
}

export function ScreenHeader({
  title,
  backLabel,
  onBack,
  c,
}: {
  title: string;
  backLabel: string;
  onBack: () => void;
  c: Colors;
}) {
  return (
    <View style={[styles.header, { borderBottomColor: c.border }]}>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={backLabel} hitSlop={12} style={styles.back}>
        <Text style={{ color: c.accent, fontSize: 24 }}>←</Text>
      </Pressable>
      <Text style={[styles.headerTitle, { color: c.text }]} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

/** A label/value row that is tappable, used for days and months. */
export function ListRow({
  label,
  value,
  muted,
  bold,
  onPress,
  c,
}: {
  label: string;
  value: string;
  muted?: boolean;
  bold?: boolean;
  onPress?: () => void;
  c: Colors;
}) {
  const weight = bold ? ('600' as const) : ('400' as const);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      <Text style={[styles.rowText, { color: c.text, fontWeight: weight }]}>{label}</Text>
      <Text style={[styles.rowText, styles.num, { color: muted ? c.muted : c.text, fontWeight: weight }]}>{value}</Text>
    </Pressable>
  );
}

export function SectionHeader({ label, value, c }: { label: string; value: string; c: Colors }) {
  return (
    <View style={[styles.section, { borderBottomColor: c.border }]}>
      <Text style={[styles.sectionText, { color: c.text }]}>{label}</Text>
      <Text style={[styles.sectionText, styles.num, { color: c.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  back: { paddingHorizontal: 8, paddingVertical: 4 },
  headerTitle: { fontSize: 20, fontWeight: '600', marginLeft: 8, flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 },
  rowText: { fontSize: 16 },
  num: { fontVariant: ['tabular-nums'] },
  section: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingTop: 24,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionText: { fontSize: 18, fontWeight: '600' },
});
