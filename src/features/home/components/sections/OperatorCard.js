import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Star, ChevronRight } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import VerifiedBadge from '../../../../components/VerifiedBadge';
import { useTheme } from '../../../../hooks/useTheme';
import { rupees } from '../../../regionHub/utils/hubStyle';
import { T, TITLE_SCALE } from './layout';

const TINTS = ['purple', 'blue', 'green', 'amber'];

/** One verified operator: coloured initial, name + badge, rating and price. */
export default function OperatorCard({ agency: a, index, onPress }) {
  const { colors } = useTheme();
  const tint = colors.tint[TINTS[index % TINTS.length]];
  const isDark = colors.mode === 'dark';
  return (
    <PressableScale
      onPress={() => onPress(a)}
      scaleTo={0.98}
      style={[
        styles.card,
        {
          backgroundColor: isDark ? colors.surface : colors.surfaceMuted,
          borderColor: isDark ? colors.divider : 'transparent',
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${a.name}${a.isVerified ? ', verified' : ''}`}
    >
      <View style={[styles.avatar, { backgroundColor: tint.bg }]}>
        {a.avatar ? (
          <Image
            source={{ uri: a.avatar }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        ) : (
          <Text style={[styles.initial, { color: tint.fg }]}>
            {(a.name || '?')[0].toUpperCase()}
          </Text>
        )}
      </View>
      <View style={styles.copy}>
        <View style={styles.nameRow}>
          <Text
            style={[T.eventTitle, styles.name, { color: colors.heading }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TITLE_SCALE}
          >
            {a.name}
          </Text>
          {a.isVerified ? <VerifiedBadge size={15} /> : null}
        </View>
        {a.location ? (
          <Text style={[T.meta, { color: colors.textMuted }]} numberOfLines={1}>
            {a.location.split(',')[0]}
          </Text>
        ) : null}
        <View style={styles.metaRow}>
          {a.rating ? (
            <View style={styles.rating}>
              <Star size={12} color={colors.accent} fill={colors.accent} />
              <Text style={[T.meta, { color: colors.textMuted }]}>
                {a.rating.toFixed(1)}
                {a.reviewCount ? ` (${a.reviewCount})` : ''}
              </Text>
            </View>
          ) : (
            <Text style={[T.meta, { color: colors.textMuted }]}>New on TripTape</Text>
          )}
          {a.startingPrice ? (
            <View style={[styles.price, { backgroundColor: tint.bg }]}>
              <Text style={[T.tag, { color: tint.fg }]}>FROM {rupees(a.startingPrice)}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 18,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { ...T.bigTitle, fontSize: 22, lineHeight: 26 },
  copy: { flex: 1, gap: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  price: { paddingHorizontal: 8, height: 22, borderRadius: 11, justifyContent: 'center' },
});
