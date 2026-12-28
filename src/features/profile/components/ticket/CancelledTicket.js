import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING } from '../../../../theme';
import { fullDay } from '../../utils/ticketModel';
import Stamp from './Stamp';
import { T, S, TITLE_SCALE } from './styles';

/** Short stub for a cancelled booking: struck-through title, date, refund state. */
export default function CancelledTicket({ ticket, pal }) {
  const { colors } = useTheme();
  const t = colors.ticket;
  const people = `${ticket.travellers} ${ticket.travellers === 1 ? 'traveller' : 'travellers'}`;
  const refund =
    ticket.refundStatus === 'refunded'
      ? { text: 'Refunded', color: t.stampDone }
      : ticket.refundStatus === 'in_progress'
        ? { text: 'Refund in progress', color: t.warning }
        : null;
  return (
    <View
      style={[
        S.card,
        S.pad,
        styles.card,
        { backgroundColor: pal.stub, borderColor: pal.dash, borderWidth: pal.borderWidth || 1 },
      ]}
    >
      <View style={styles.copy}>
        <Text
          style={[T.title, styles.title, { color: pal.muted }]}
          numberOfLines={1}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          {ticket.title}
        </Text>
        <Text style={[T.meta, { color: pal.muted }]} numberOfLines={1}>
          {[fullDay(ticket.start), people].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <View style={styles.side}>
        <Stamp label={ticket.expired ? 'EXPIRED' : 'CANCELLED'} color={t.stampCancel} />
        {refund ? <Text style={[T.link, { color: refund.color }]}>{refund.text}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.md - 2,
    borderStyle: 'dashed',
    opacity: 0.85,
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  title: { textDecorationLine: 'line-through' },
  side: { alignItems: 'flex-end', gap: 2 },
});
