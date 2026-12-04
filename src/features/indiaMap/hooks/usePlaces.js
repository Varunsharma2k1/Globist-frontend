/**
 * usePlaces — map pins: real tapes grouped by their tagged location
 *   [{ id, name, state, lat, lng, count }]   (count = tapes there)
 * from GET /api/places (see api/places). Locations with 0 tapes aren't
 * returned, so they never show on the map.
 *
 * Read through the app's public-data cache (cache/catalog): preloaded during
 * the splash and kept on disk, so pins are there on the first frame (and
 * offline). Refreshed whenever the screen comes into view, so a newly posted
 * tape's pin shows up quickly.
 */
import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import * as catalog from '../../../cache/catalog';

const NONE = [];

export function usePlaces() {
  const [places, setPlaces] = useState(() => catalog.peek('places') || NONE);
  const [loading, setLoading] = useState(() => !catalog.peek('places'));
  const [error, setError] = useState(null);

  // Any refresh (here or elsewhere) updates every map on screen.
  useEffect(
    () =>
      catalog.subscribe((key) => {
        if (key === 'places') setPlaces(catalog.peek('places') || NONE);
      }),
    []
  );

  const refresh = useCallback(async () => {
    try {
      await catalog.load('places', { force: true });
      setError(null);
    } catch (e) {
      setError(e.message || 'Could not load places');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  return { places, loading, error, refresh };
}
