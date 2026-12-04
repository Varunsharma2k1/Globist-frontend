import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import RateTripSheet from './RateTripSheet';
import { getRequiredRatings } from '../../../api/reviews';
import { useAuth } from '../../../hooks/useAuth';

const listeners = new Set();

/**
 * Ask the gate to check now, e.g. right after a tape is posted.
 * `intro`: a line shown above the stars ("Tape posted! ₹250 added…").
 * `onDone`: runs once nothing is left to rate (straight away if nothing was).
 */
export const requestRatingCheck = (opts = {}) => {
  if (!listeners.size) return opts.onDone?.();
  listeners.forEach((fn) => fn(opts));
};

/**
 * Mounted once over the whole app. Every trip the traveller tagged in a tape
 * must be rated (stars; the comment is optional) before they carry on: the sheet can't
 * be dismissed. The list comes from the server, so closing the app doesn't
 * skip it; it's checked on sign-in, when the app comes back to the
 * foreground, and when asked (requestRatingCheck).
 */
export default function RatingGate() {
  const { user } = useAuth();
  const eligible = Boolean(user && !user.isGuest && user._id && user.role !== 'agency');
  const [queue, setQueue] = useState([]);
  const pending = useRef(null); // { intro, onDone } from requestRatingCheck

  const check = useCallback(
    async (opts) => {
      if (opts) pending.current = opts;
      if (!eligible) {
        pending.current?.onDone?.();
        pending.current = null;
        return;
      }
      const list = await getRequiredRatings().catch(() => null);
      if (list === null) return; // offline: try again next time
      setQueue(list);
      if (!list.length) {
        pending.current?.onDone?.();
        pending.current = null;
      }
    },
    [eligible]
  );

  useEffect(() => {
    check();
    listeners.add(check);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      listeners.delete(check);
      sub.remove();
    };
  }, [check]);

  const first = queue[0];
  // Same object while the same trip is shown, so typing isn't reset on re-render.
  const firstId = first ? String(first.bookingId) : null;
  const target = useMemo(
    () => (first ? { ...first, intro: pending.current?.intro } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [firstId]
  );

  return (
    <RateTripSheet
      required
      target={target}
      onClose={() => {}}
      onSaved={() => {
        if (pending.current) pending.current.intro = null; // shown once
        setQueue((q) => q.slice(1));
        check(); // next one, or done
      }}
    />
  );
}
