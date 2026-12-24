import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Check, Video } from 'lucide-react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING, RADIUS } from '../../../../theme';
import Barcode from './Barcode';
import Stamp from './Stamp';
import TravellerAvatars from './TravellerAvatars';
import { T, S, TITLE_SCALE } from './styles';

/** Below the perforation: travellers/boarding + barcode, or tape status + stamp. */
export default function TicketStub({ ticket, pal, onPay, onPostTape, onGroup }) {
  const { colors } = useTheme();
  const t = colors.ticket;
  const people = `${ticket.travellers} ${ticket.travellers === 1 ? 'traveller' : 'travellers'}`;

  if (ticket.kind === 'upcoming') {
    return (
      <View style={[styles.row, S.pad]}>
        <View style={styles.fields}>
          <View>
            <Text style={[T.label, { color: pal.muted }]}>TRAVELLERS</Text>
            {ticket.group.length ? (
              <TravellerAvatars ticket={ticket} pal={pal} onPress={onGroup} />
            ) : (
              <Text style={[T.value, { color: pal.text }]} maxFontSizeMultiplier={TITLE_SCALE}>
                {ticket.travellers}
              </Text>
            )}
          </View>
          <View>
            <Text style={[T.label, { color: pal.muted }]}>BOARDS IN</Text>
            <Text style={[T.value, { color: t.accent }]} maxFontSizeMultiplier={TITLE_SCALE}>
              {ticket.boardsIn}
            </Text>
          </View>
        </View>
        {(ticket.paymentDue || ticket.balanceDue) && onPay ? (
          <Pressable
            onPress={onPay}
            hitSlop={SPACING.sm}
            accessibilityRole="button"
            accessibilityLabel={`${ticket.paymentDue ? 'Complete payment' : 'Pay the balance'} for ${ticket.title}`}
            style={[styles.payBtn, { backgroundColor: t.pill }]}
          >
            <Text style={[T.link, { color: ticket.paymentDue ? t.pillWarning : t.pillText }]}>
              {ticket.paymentDue ? 'Complete payment' : 'Pay balance'}
            </Text>
          </Pressable>
        ) : (
          <Barcode color={pal.text} />
        )}
      </View>
    );
  }

  // Completed
  return (
    <View style={[styles.row, S.pad]}>
      {ticket.tapePosted ? (
        <View style={styles.posted}>
          <Check size={14} color={t.stampDone} strokeWidth={3} />
          <Text style={[T.meta, { color: t.stampDone }]} numberOfLines={1}>
            Tape posted · reward added
          </Text>
        </View>
      ) : onPostTape ? (
        <Pressable
          onPress={onPostTape}
          hitSlop={SPACING.sm}
          accessibilityRole="button"
          accessibilityLabel={`Post a tape for ${ticket.title}`}
          style={[styles.tapeBtn, { backgroundColor: t.pill }]}
        >
          <Video size={14} color={t.cream} />
          <Text style={[T.link, { color: t.cream }]}>Post a tape</Text>
        </Pressable>
      ) : (
        <Text style={[T.meta, { color: pal.muted }]}>{people}</Text>
      )}
      <Stamp label="COMPLETED" color={t.stampDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingTop: SPACING.sm + 2,
    paddingBottom: SPACING.md - 2,
  },
  fields: { flexDirection: 'row', gap: SPACING.lg },
  payBtn: {
    paddingHorizontal: SPACING.sm + SPACING.xs,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
  },
  posted: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.xs + 2 },
  tapeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
    paddingHorizontal: SPACING.sm + SPACING.xs,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
  },
});
