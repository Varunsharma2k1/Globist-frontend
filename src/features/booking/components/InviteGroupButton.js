import React, { useState } from 'react';
import { Alert } from 'react-native';
import Button from '../../../components/Button';
import { createPassInvite } from '../../../api/passes';
import { openWhatsapp } from '../utils/whatsapp';

/**
 * "Who's coming?": sends the shared-pass link to friends on WhatsApp (they
 * pick the chat there). Friends who join get the trip in My Trips, can
 * check in and post their own tape. No phone numbers are stored by TripTape.
 */
export default function InviteGroupButton({ bookingId, tripName, style }) {
  const [busy, setBusy] = useState(false);
  const invite = async () => {
    setBusy(true);
    try {
      const { webUrl, appUrl } = await createPassInvite(bookingId);
      const text = `Join me on ${tripName || 'our trip'} with TripTape 🎒 ${webUrl || appUrl}`;
      await openWhatsapp(`https://wa.me/?text=${encodeURIComponent(text)}`);
    } catch (e) {
      Alert.alert('Invite', e?.response?.data?.message || 'Could not make the invite. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button
      title="Invite your group on WhatsApp"
      variant="outline"
      onPress={invite}
      loading={busy}
      style={style}
    />
  );
}
