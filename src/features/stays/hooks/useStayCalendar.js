import { useEffect, useState } from 'react';
import { getStayCalendar } from '../../../api/stays';
import { CALENDAR_DAYS } from '../utils/stayDates';

/**
 * Which nights are free or sold out, fetched fresh each time the picker
 * opens (bookings change it). Returns a map day → { left, soldOut }. If it
 * fails the picker still works; the server checks every booking anyway.
 */
export function useStayCalendar(stayId, open) {
  const [nights, setNights] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !stayId) return undefined;
    let alive = true;
    setLoading(true);
    getStayCalendar(stayId, { days: CALENDAR_DAYS })
      .then((r) => {
        if (alive) setNights(Object.fromEntries((r.days || []).map((d) => [d.date, d])));
      })
      .catch((e) => console.warn('[stays] calendar failed', e?.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [stayId, open]);

  return { nights, loading };
}
