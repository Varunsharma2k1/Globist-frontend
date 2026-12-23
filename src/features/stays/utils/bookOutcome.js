import { Alert } from 'react-native';

const time = (iso) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : null;

/**
 * After "Book" on a stay: booked, or (online payment on) payment not finished
 * and the beds held until a time. Both offer the booking screen, where an
 * unpaid booking can be paid or released.
 *
 * @param {{ booking, paid: boolean, pay?: { reason, message } }} outcome  from useStay().book
 * @param {{ navigation, stayName: string, unit: string }} ctx  unit e.g. "beds are" / "room is"
 */
export function showBookOutcome({ booking, paid, pay }, { navigation, stayName, unit }) {
  const view = {
    text: 'View booking',
    onPress: () =>
      booking?._id
        ? navigation.navigate('StayBooking', { bookingId: booking._id })
        : navigation.navigate('MyStays'),
  };
  if (paid) {
    Alert.alert(
      'You’re booked! 🎒',
      `${stayName} is expecting you. Your booking and invoice are in My stays.`,
      [{ text: 'OK', style: 'cancel' }, view]
    );
    return;
  }
  const until = time(booking?.holdExpiresAt);
  Alert.alert(
    pay?.reason === 'cancelled' ? 'Payment not finished' : 'Payment didn’t go through',
    `${pay?.message ? `${pay.message}\n\n` : ''}Your ${unit} held${
      until ? ` until ${until}` : ' for a few minutes'
    }. Finish paying from the booking.`,
    [{ text: 'Later', style: 'cancel' }, view]
  );
}
