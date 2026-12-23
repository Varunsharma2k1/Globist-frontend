import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getExploreTrips, getAgencyTrips } from '../../../api';
import { useAuth } from '../../../hooks/useAuth';
import { sameAgency } from '../utils/agencyProfile';

const isServerId = (id) => /^[a-f0-9]{24}$/.test(String(id || ''));

/**
 * The agency and its trips for the profile screen.
 *   - Real agencies (MongoDB id): GET /agencies/:id
 *   - App-only demo agencies (no server id): trips from Explore, by name.
 * Reviews are the star ratings (see features/ratings), loaded by AgencyRatings.
 *
 * @param {Object} baseAgency - the agency object carried from the tapped card/reel
 */
export function useAgencyProfile(baseAgency) {
  const { user } = useAuth();
  const agencyId = isServerId(baseAgency?._id) ? baseAgency._id : null;
  const [serverAgency, setServerAgency] = useState(null);
  const [trips, setTrips] = useState([]);
  const [stays, setStays] = useState([]); // a stays business's property
  const [loading, setLoading] = useState(true);
  // Coming back to the page (e.g. after adding photos in the business
  // profile) reloads it quietly: no skeleton, the new details just appear.
  const [refresh, setRefresh] = useState(0);
  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (seen.current) setRefresh((n) => n + 1);
      seen.current = true;
    }, [])
  );

  useEffect(() => {
    let alive = true;
    if (!refresh) setLoading(true);
    const load = agencyId
      ? getAgencyTrips(agencyId).then(({ agency, trips: list, stays: property }) => {
          if (!alive) return;
          setServerAgency(agency);
          setTrips(list);
          setStays(property);
        })
      : getExploreTrips().then((data) => {
          if (alive) setTrips((data.trips || []).filter((t) => sameAgency(t.agency, baseAgency)));
        });
    load
      .catch((error) => console.warn('[useAgencyProfile] trips:', error?.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [agencyId, baseAgency, refresh]);

  const agency = useMemo(
    () => ({ ...baseAgency, ...(serverAgency || {}) }),
    [baseAgency, serverAgency]
  );

  // Only this agency's own account owns it (not any agency account).
  const ownerId = agency.owner?._id || agency.owner;
  const canEdit = Boolean(user?._id && ownerId && String(ownerId) === String(user._id));

  // Stays-only businesses have no trips (pages from before `kinds` are trips).
  const kinds = agency.kinds?.length ? agency.kinds : ['trips'];

  return { agency, trips, stays, kinds, loading, canEdit };
}

export default useAgencyProfile;
