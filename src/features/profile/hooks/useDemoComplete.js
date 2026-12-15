import { useCallback } from 'react';
import { Alert } from 'react-native';
import { demoCompleteBooking } from '../../../api/trips';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { CONFIG } from '../../../config';

/**
 * Demo shortcut (long-press an upcoming ticket): mark it completed so a tape
 * can be posted now. Returns null in production builds, and the server
 * refuses it there anyway.
 */
export function useDemoComplete() {
  const { markTripCompleted, myBookings } = useTripLedger();
  const run = useCallback(
    (ticket) => {
      const lb = myBookings.find((b) => b._id === ticket.ledgerId);
      if (!lb || ticket.kind !== 'upcoming') return;
      Alert.alert(
        'Mark trip as completed?',
        'Demo only: real trips complete by themselves the day after they end. This lets you post a tape for this trip now.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Mark completed',
            onPress: async () => {
              try {
                if (lb.backendId) await demoCompleteBooking(lb.backendId);
                markTripCompleted(lb._id);
              } catch (e) {
                Alert.alert(
                  'Could not complete',
                  e.response?.data?.message || 'Check your connection.'
                );
              }
            },
          },
        ]
      );
    },
    [myBookings, markTripCompleted]
  );
  return CONFIG.APP_ENV !== 'production' ? run : null;
}
