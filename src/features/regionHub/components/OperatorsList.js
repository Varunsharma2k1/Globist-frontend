import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Star, ChevronRight } from 'lucide-react-native';
import VerifiedBadge from '../../../components/VerifiedBadge';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { rupees } from '../utils/hubStyle';

/** Top verified operators in the region + "All N operators". */
export default function OperatorsList({ agencies, total, onOpen, onAll }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surfaceMuted }]}>
      {agencies.map((a, i) => (
        <Pressable
          key={a._id}
          onPress={() => onOpen(a)}
          style={({ pressed }) => [
            styles.row,
            i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
            pressed && { opacity: 0.6 },
          ]}
          accessibilityRole="button"
        >
          <View style={[styles.avatar, { backgroundColor: colors.surface }]}>
            <Text style={[styles.initial, { color: colors.ink }]}>{(a.name || '?')[0]}</Text>
          </View>
          <View style={styles.copy}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {a.name}
              </Text>
              {a.isVerified ? <VerifiedBadge size={13} /> : null}
            </View>
            <View style={styles.metaRow}>
              {a.rating ? (
                <>
                  <Star size={11} color={colors.accent} fill={colors.accent} />
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    {a.rating.toFixed(1)}
                    {a.reviewCount ? ` (${a.reviewCount})` : ''}
                  </Text>
                </>
              ) : null}
              {a.startingPrice ? (
                <Text style={[styles.meta, { color: colors.textMuted }]}>
                  {a.rating ? '  ·  ' : ''}from {rupees(a.startingPrice)}
                </Text>
              ) : null}
            </View>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </Pressable>
      ))}
      {total > 0 ? (
        <Pressable
          onPress={onAll}
          style={({ pressed }) => [
            styles.all,
            { borderTopColor: colors.divider },
            pressed && { opacity: 0.6 },
          ]}
          accessibilityRole="button"
        >
          <Text style={[styles.allText, { color: colors.ink }]}>All {total} operators</Text>
          <ChevronRight size={16} color={colors.ink} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.md, paddingHorizontal: SPACING.md - 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.md - 4 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { ...FONTS.heading, fontSize: 16 },
  copy: { flex: 1, marginHorizontal: SPACING.md - 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { ...FONTS.semibold, fontSize: 15, flexShrink: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  meta: { ...FONTS.body, fontSize: 12.5 },
  all: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: SPACING.md - 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  allText: { ...FONTS.semibold, fontSize: 14 },
});
