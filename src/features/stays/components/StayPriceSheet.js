import React, { useRef } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import Button from '../../../components/Button';
import BottomSheet, { SHEET_CLOSE_MS } from '../../../components/BottomSheet';
import { useTheme } from '../../../hooks/useTheme';
import { prettyDay } from '../../../api/stays';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { inr } from '../utils/stayForm';


/**
 * Price breakup for the current pick, from the bottom bar: price per
 * bed/room per night × how many × nights, GST at the host's rate, total.
 * The same sums the server charges (stays.public quote), so nothing changes
 * at booking.
 */
export default function StayPriceSheet(props) {
  // Keep showing the last pick while the sheet slides away, so its content
  // never blanks out mid-close.
  const last = useRef(null);
  if (props.room) last.current = props;
  if (!last.current) return null;
  const { visible, onClose, loading, onBook } = props;
  return (
    <PriceBreakup
      {...last.current}
      visible={visible}
      onClose={onClose}
      loading={loading}
      onBook={onBook}
    />
  );
}

function PriceBreakup({
  visible,
  onClose,
  room,
  units,
  nights,
  checkIn,
  checkOut,
  gstPercent,
  price,
  loading,
  onBook,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const unit = room.kind === 'dorm' ? 'bed' : 'room';
  const units_ = `${units} ${unit}${units === 1 ? '' : 's'}`;
  const nights_ = `${nights} night${nights === 1 ? '' : 's'}`;
  const muted = { color: colors.textMuted };
  const ink = { color: colors.heading };

  return (
    <BottomSheet visible={visible} onClose={onClose} dragBody>
      <View style={[styles.body, { paddingBottom: insets.bottom + SPACING.md }]}>
        <View style={styles.header}>
            <Text style={[styles.heading, ink]}>Price breakup</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close">
              <X size={20} color={colors.text} />
            </Pressable>
          </View>

          <View style={[styles.pick, { backgroundColor: colors.surfaceMuted }]}>
            <Text style={[styles.pickName, ink]}>{room.name}</Text>
            <Text style={[styles.small, muted]}>
              {`${prettyDay(checkIn)} → ${prettyDay(checkOut)} · ${nights_} · ${units_}`}
            </Text>
          </View>

          <Row
            label={`${inr(price.perNight)} × ${units_} × ${nights_}`}
            value={inr(price.base)}
            colors={colors}
          />
          <Text style={[styles.small, styles.note, muted]}>
            {`${inr(price.perNight)} per ${unit} per night`}
          </Text>
          <Row
            label={gstPercent ? `GST (${gstPercent}%)` : 'GST'}
            value={gstPercent ? inr(price.tax) : 'Not charged'}
            colors={colors}
          />
          <View style={[styles.total, { borderTopColor: colors.divider }]}>
            <Text style={[styles.totalText, ink]}>Total</Text>
            <Text style={[styles.totalText, ink]}>{inr(price.total)}</Text>
          </View>
          <Text style={[styles.small, styles.foot, muted]}>
            {gstPercent
              ? `GST is charged by the property at ${gstPercent}%. This is the full amount, no extra fees.`
              : 'This is the full amount, no extra fees.'}
          </Text>

          <Button
            title={`Book for ${inr(price.total)}`}
            loading={loading}
            onPress={() => {
              onClose();
              // Let the sheet slide away first: iOS drops an alert opened while a modal closes.
              setTimeout(onBook, SHEET_CLOSE_MS);
            }}
          />
      </View>
    </BottomSheet>
  );
}

function Row({ label, value, colors }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: colors.heading }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: SPACING.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { ...FONTS.heading, fontSize: 18 },
  pick: { borderRadius: RADIUS.md, padding: SPACING.md, marginVertical: SPACING.md },
  pickName: { ...FONTS.semibold, fontSize: 15 },
  small: { ...FONTS.body, fontSize: 13, lineHeight: 18, marginTop: 2 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingVertical: 6,
  },
  rowLabel: { ...FONTS.body, fontSize: 15, flexShrink: 1 },
  rowValue: { ...FONTS.semibold, fontSize: 15 },
  note: { marginTop: -4, marginBottom: 4 },
  total: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: SPACING.sm,
    paddingTop: SPACING.md,
  },
  totalText: { ...FONTS.heading, fontSize: 18 },
  foot: { marginTop: SPACING.sm, marginBottom: SPACING.md },
});
