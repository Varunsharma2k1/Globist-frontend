import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import TripRail from '../../../components/TripRail';
import { topInterests, tripsForInterest, subscribeTaste } from '../../taste/taste';

const LABELS = {
  mountain: 'mountain',
  snow: 'snow',
  valley: 'valley',
  beach: 'beach',
  desert: 'desert',
  jungle: 'forest',
};

/**
 * "Because you watched Manali": trips matching what this person has been
 * watching on Tapes. Appears once there's enough signal and keeps adapting,
 * so the app gets more useful the more it's used.
 */
export default function BecauseYouWatched({ trips, navigation }) {
  const [pick, setPick] = useState({ reason: null, trips: [] });

  const refresh = useCallback(() => {
    topInterests()
      .then((interest) => setPick(tripsForInterest(trips, interest)))
      .catch(() => {});
  }, [trips]);

  useFocusEffect(refresh);
  useEffect(() => subscribeTaste(refresh), [refresh]);

  if (!pick.reason || !pick.trips.length) return null;
  const label = LABELS[pick.reason] ? `${LABELS[pick.reason]} tapes` : pick.reason;

  return (
    <TripRail
      title={`Because you watched ${label}`}
      subtitle="Trips picked from what you've been watching"
      trips={pick.trips}
      onOpen={(t) => navigation.navigate('TripDetail', { tripId: t._id, title: t.title })}
      style={{ marginTop: 0, marginBottom: 24 }}
    />
  );
}
