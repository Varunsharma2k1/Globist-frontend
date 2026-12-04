import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getMyRatings } from '../../../api/reviews';
import { useAuth } from '../../../hooks/useAuth';

/** { [serverBookingId]: { stars, text } } for the signed-in traveller, refreshed on focus. */
export function useMyRatings() {
  const { user } = useAuth();
  const [ratings, setRatings] = useState({});
  const signedIn = Boolean(user && !user.isGuest);

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return;
      getMyRatings()
        .then(setRatings)
        .catch(() => {});
    }, [signedIn])
  );

  const remember = useCallback(
    ({ bookingId, stars, text }) => setRatings((r) => ({ ...r, [bookingId]: { stars, text } })),
    []
  );
  return { ratings, remember };
}
