import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SPACING } from '../../../../theme';
import DashLine from './DashLine';
import { T, S, TITLE_SCALE } from './styles';

/** START date ┄┄ 6D / 5N ┄┄ END date. */
export default function TicketDates({ ticket, pal }) {
  return (
    <View style={[styles.row, S.pad]}>
      <View>
        <Text style={[T.label, { color: pal.muted }]}>START</Text>
        <Text style={[T.date, { color: pal.text }]} maxFontSizeMultiplier={TITLE_SCALE}>
          {ticket.startLabel}
        </Text>
      </View>
      <View style={styles.mid}>
        <DashLine color={pal.dash} style={styles.dash} />
        {ticket.durationLabel ? (
          <Text style={[T.label, { color: pal.muted }]}>{ticket.durationLabel}</Text>
        ) : null}
        <DashLine color={pal.dash} style={styles.dash} />
      </View>
      <View style={styles.end}>
        <Text style={[T.label, { color: pal.muted }]}>END</Text>
        <Text style={[T.date, { color: pal.text }]} maxFontSizeMultiplier={TITLE_SCALE}>
          {ticket.endLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    paddingTop: 2,
    paddingBottom: SPACING.md - 2,
  },
  mid: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.xs + 2 },
  dash: { flex: 1 },
  end: { alignItems: 'flex-end' },
});
