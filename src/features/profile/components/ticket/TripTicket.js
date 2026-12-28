import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { RADIUS } from '../../../../theme';
import TicketTop from './TicketTop';
import TicketDates from './TicketDates';
import TicketPerforation from './TicketPerforation';
import TicketStub from './TicketStub';
import CancelledTicket from './CancelledTicket';
import { ticketPalette, S, OUTLINE } from './styles';

/**
 * One booking as a boarding pass. Tapping the ticket opens its invoice; the
 * buttons inside (rate, pay, post a tape) are their own targets.
 */
function TripTicket({
  ticket,
  onOpen,
  onRate,
  onPay,
  onPostTape,
  onLongPress,
  onGroup,
  onWhatsapp,
  onPaid,
  onCheckIn,
}) {
  const { colors } = useTheme();
  const pal = ticketPalette(ticket.kind, colors);
  return (
    <PressableScale
      scaleTo={0.98}
      onPress={() => onOpen(ticket)}
      onLongPress={onLongPress ? () => onLongPress(ticket) : undefined}
      accessibilityRole="button"
      accessibilityLabel={ticket.a11y}
    >
      {ticket.kind === 'cancelled' ? (
        <CancelledTicket ticket={ticket} pal={ticketPalette('cancelled', colors)} />
      ) : (
        <View
          style={[
            S.card,
            styles.card,
            pal.shadow,
            { backgroundColor: pal.bg, borderColor: pal.border, borderWidth: pal.borderWidth },
          ]}
        >
          <TicketTop
            ticket={ticket}
            pal={pal}
            onRate={
              ticket.serverId && !ticket.companion && onRate ? () => onRate(ticket) : undefined
            }
          />
          <TicketDates ticket={ticket} pal={pal} />
          <TicketPerforation pal={pal} />
          <View style={[styles.stub, { backgroundColor: pal.stub }]}>
            <TicketStub
              ticket={ticket}
              pal={pal}
              onPay={ticket.tripId && onPay ? () => onPay(ticket) : undefined}
              onPostTape={
                (ticket.ledgerId || ticket.canPostTape) && onPostTape
                  ? () => onPostTape(ticket)
                  : undefined
              }
              onGroup={ticket.serverId && onGroup ? () => onGroup(ticket) : undefined}
              onWhatsapp={ticket.serverId && onWhatsapp ? () => onWhatsapp(ticket) : undefined}
              onPaid={ticket.serverId && onPaid ? () => onPaid(ticket) : undefined}
              onCheckIn={ticket.serverId && onCheckIn ? () => onCheckIn(ticket) : undefined}
            />
          </View>
        </View>
      )}
    </PressableScale>
  );
}

// The perforation row reaches over the outline; the card must not clip it.
const styles = StyleSheet.create({
  card: { overflow: 'visible' },
  stub: {
    borderBottomLeftRadius: RADIUS.lg - OUTLINE,
    borderBottomRightRadius: RADIUS.lg - OUTLINE,
  },
});

export default memo(TripTicket);
