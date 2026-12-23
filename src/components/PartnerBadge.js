import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BedDouble, Map, Handshake } from 'lucide-react-native';
import { useTheme } from '../hooks/useTheme';
import { FONTS, RADIUS } from '../theme';
import { businessKindLabel } from '../utils/businessKind';

/**
 * Small pills under a business's name: "TripTape partner" (approved
 * businesses only) and what it is ("Trip agency" / "Hostel & stays"), so a
 * hostel and a trip agency can be told apart at a glance.
 */
export default function PartnerBadge({ kinds, verified, style }) {
  const { colors } = useTheme();
  const list = Array.isArray(kinds) && kinds.length ? kinds : ['trips'];
  const KindIcon = list.includes('stays') && !list.includes('trips') ? BedDouble : Map;
  const pill = [styles.pill, { backgroundColor: colors.surfaceMuted }];

  return (
    <View style={[styles.row, style]}>
      {verified ? (
        <View style={pill}>
          <Handshake size={12} color={colors.verified} />
          <Text style={[styles.text, { color: colors.verified }]}>TripTape partner</Text>
        </View>
      ) : null}
      <View style={pill}>
        <KindIcon size={12} color={colors.textMuted} />
        <Text style={[styles.text, { color: colors.textMuted }]}>{businessKindLabel(list)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  text: { ...FONTS.semibold, fontSize: 12, lineHeight: 15 },
});
