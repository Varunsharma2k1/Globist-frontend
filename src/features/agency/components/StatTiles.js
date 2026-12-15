import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/** The agency dashboard's number tiles (3 per row); each opens its page. */
export default function StatTiles({ tiles }) {
  const { colors } = useTheme();
  return (
    <View style={styles.grid}>
      {tiles.map((t) => (
        <Pressable
          key={t.label}
          onPress={t.onPress}
          style={({ pressed }) => [
            styles.tile,
            { backgroundColor: colors.surfaceMuted },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={`${t.label}: ${t.value}`}
        >
          <View style={styles.top}>
            <Text
              style={[styles.value, { color: colors.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {t.value}
            </Text>
            <ChevronRight size={14} color={colors.textMuted} />
          </View>
          <Text style={[styles.label, { color: colors.textMuted }]}>{t.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.lg },
  tile: {
    width: '31.5%',
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  value: { ...FONTS.heading, fontSize: 18, flexShrink: 1 },
  label: { ...FONTS.body, fontSize: 11, marginTop: 2 },
  pressed: { opacity: 0.6 },
});
