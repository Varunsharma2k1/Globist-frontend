import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getMyAgency, apiMessage } from '../../../api/agencyPortal';

/** The agency dashboard data, refreshed every time the screen comes into view. */
export function useMyAgency(enabled = true) {
  const [data, setData] = useState({ agency: undefined, stats: null });
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!enabled) return;
    try {
      setData(await getMyAgency());
      setError(null);
    } catch (e) {
      setError(apiMessage(e, 'Could not load your agency'));
    }
  }, [enabled]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return {
    ...data,
    loading: data.agency === undefined && !error,
    error,
    refreshing,
    refresh,
    reload: load,
  };
}
