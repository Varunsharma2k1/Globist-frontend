import { useState } from 'react';
import { Alert, Share } from 'react-native';
import { createPassInvite, removeFromPass } from '../../../api/passes';

const errText = (e, fallback) => e?.response?.data?.message || fallback;

/**
 * Actions on a shared pass: share the join link (booker), remove someone
 * (booker) or leave (co-traveller). `onChanged` reloads My Trips.
 */
export function usePassGroup({ onChanged } = {}) {
  const [busy, setBusy] = useState(null); // 'share' | userId

  const share = async (ticket) => {
    setBusy('share');
    try {
      const inv = await createPassInvite(ticket.serverId);
      const link = inv.webUrl || inv.appUrl;
      await Share.share({
        message: `I booked ${inv.tripTitle} on TripTape 🎒 Join my pass so the trip shows up for you too: ${link}`,
      });
    } catch (e) {
      Alert.alert('Couldn’t make a link', errText(e, 'Check your connection and try again.'));
    } finally {
      setBusy(null);
    }
  };

  const run = async (ticket, person) => {
    setBusy(person._id);
    try {
      await removeFromPass(ticket.serverId, person._id);
      onChanged?.();
      return true;
    } catch (e) {
      Alert.alert('Couldn’t update the pass', errText(e, 'Check your connection and try again.'));
      return false;
    } finally {
      setBusy(null);
    }
  };

  /** Booker removes `person`; resolves true once done. */
  const remove = (ticket, person) =>
    new Promise((resolve) =>
      Alert.alert(`Remove ${person.name}?`, 'The trip disappears from their My Trips.', [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Remove', style: 'destructive', onPress: () => run(ticket, person).then(resolve) },
      ])
    );

  /** Co-traveller leaves (`me` is their own person entry). */
  const leave = (ticket, me) =>
    new Promise((resolve) =>
      Alert.alert('Leave this pass?', 'The trip disappears from your My Trips.', [
        { text: 'Stay', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Leave', style: 'destructive', onPress: () => run(ticket, me).then(resolve) },
      ])
    );

  return { share, remove, leave, busy };
}
