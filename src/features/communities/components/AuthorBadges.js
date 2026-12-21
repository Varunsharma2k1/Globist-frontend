import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BadgeCheck, Mountain } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { RADIUS, FONTS } from '../../../theme';

/**
 * Small badges next to an author's name in a community:
 *   been-there : completed a trip booked on TripTape in this community's region
 *   operator   : a travel agency
 * The server decides who gets them (communities.trust.js); this only draws them.
 * Outline only, black or white with the theme, like the post-type chip.
 */
export default function AuthorBadges({ badges }) {
  const { colors } = useTheme();
  if (!badges?.length) return null;

  const LOOK = {
    'been-there': {
      label: 'Been there',
      icon: BadgeCheck,
    },
    operator: {
      label: 'Operator',
      icon: Mountain,
    },
  };

  return (
    <View style={styles.row}>
      {badges
        .filter((b) => LOOK[b])
        .map((b) => {
          const { label, icon: Icon } = LOOK[b];
          return (
            <View key={b} style={[styles.badge, { borderColor: colors.ink }]}>
              <Icon size={11} color={colors.ink} />
              <Text style={[styles.text, { color: colors.ink }]}>{label}</Text>
            </View>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 0,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  text: { ...FONTS.semibold, fontSize: 11, lineHeight: 15 },
});
