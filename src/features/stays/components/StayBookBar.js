import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ChevronUp } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { inr } from '../utils/stayForm';
import StayPriceSheet from './StayPriceSheet';

/**
 * Sticky bottom bar on a stay: the total for the pick (incl. GST) and Book.
 * Tapping the total opens the price breakup (StayPriceSheet).
 */
export default function StayBookBar({
  room,
  units,
  nights,
  checkIn,
  checkOut,
  gstPercent,
  price,
  startingPrice,
  loading,
  onBook,
  label = 'Book', // 'Book on WhatsApp' in WhatsApp mode, 'Bookings open soon' when closed
  closed = false,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [breakup, setBreakup] = useState(false);
  const sub = room
    ? `${nights} ${nights === 1 ? 'night' : 'nights'}${price.tax ? ` · incl. ${inr(price.tax)} GST` : ''}`
    : `from ${inr(startingPrice)} / night`;
  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.divider,
          paddingBottom: insets.bottom + SPACING.sm,
        },
      ]}
    >
      <Pressable
        style={styles.flex}
        onPress={room ? () => setBreakup(true) : undefined}
        disabled={!room}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={room ? `Total ${inr(price.total)}. See price breakup` : undefined}
      >
        <View style={styles.totalRow}>
          <Text style={[styles.total, { color: colors.text }]}>
            {room ? inr(price.total) : 'Pick a room'}
          </Text>
          {room ? <ChevronUp size={18} color={colors.textMuted} /> : null}
        </View>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          {sub}
          {room ? (
            <Text style={[styles.link, { color: colors.text }]}> · Price details</Text>
          ) : null}
        </Text>
      </Pressable>
      <Button
        title={closed ? 'Bookings open soon' : label}
        onPress={closed ? undefined : onBook}
        loading={loading}
        style={[styles.cta, (!room || closed) && styles.off]}
      />
      <StayPriceSheet
        visible={breakup}
        onClose={() => setBreakup(false)}
        room={room}
        units={units}
        nights={nights}
        checkIn={checkIn}
        checkOut={checkOut}
        gstPercent={gstPercent}
        price={{ ...price, perNight: room?.pricePerNight || 0 }}
        loading={loading}
        onBook={onBook}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md + 4,
    paddingTop: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  flex: { flex: 1 },
  totalRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  total: { ...FONTS.heading, fontSize: 18 },
  link: { ...FONTS.semibold, textDecorationLine: 'underline' },
  meta: { ...FONTS.body, fontSize: 13, marginTop: 2 },
  cta: { minWidth: 120 },
  off: { opacity: 0.4 },
});
