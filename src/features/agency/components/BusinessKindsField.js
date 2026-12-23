import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Mountain, BedDouble, Check } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

export const BUSINESS_KINDS = [
  { key: 'trips', label: 'Travel agency', hint: 'Trips with set departures', Icon: Mountain },
  { key: 'stays', label: 'Hostel / Stay', hint: 'Beds and rooms by the night', Icon: BedDouble },
];

/** "What do you run?": travel agency, hostel/stay, or both (at least one). */
export default function BusinessKindsField({ value = [], onChange }) {
  const { colors } = useTheme();
  const toggle = (k) => {
    const next = value.includes(k) ? value.filter((x) => x !== k) : [...value, k];
    if (next.length) onChange(next);
  };
  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: colors.text }]}>What do you run? *</Text>
      <Text style={[styles.hint, { color: colors.textMuted }]}>Pick one or both.</Text>
      {BUSINESS_KINDS.map(({ key, label, hint, Icon }) => {
        const on = value.includes(key);
        return (
          <Pressable
            key={key}
            onPress={() => toggle(key)}
            style={[
              styles.card,
              { borderColor: on ? colors.ink : colors.divider },
              on && { backgroundColor: colors.surfaceMuted },
            ]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${label}. ${hint}`}
          >
            <View style={[styles.icon, { backgroundColor: on ? colors.ink : colors.surfaceMuted }]}>
              <Icon size={20} color={on ? colors.inkContrast : colors.ink} />
            </View>
            <View style={styles.copy}>
              <Text style={[styles.title, { color: colors.text }]}>{label}</Text>
              <Text style={[styles.sub, { color: colors.textMuted }]}>{hint}</Text>
            </View>
            {on ? <Check size={18} color={colors.ink} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: SPACING.md },
  label: { ...FONTS.semibold, fontSize: 14 },
  hint: { ...FONTS.body, fontSize: 12, marginTop: 2, marginBottom: SPACING.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    marginBottom: SPACING.sm,
  },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1 },
  title: { ...FONTS.semibold, fontSize: 15 },
  sub: { ...FONTS.body, fontSize: 12, marginTop: 2 },
});
