import { useEffect, useReducer } from 'react';

/**
 * Tapes deleted in this session. Every list that may still hold one (the
 * feed, My posts, an agency's tapes, the viewer) filters through here, so a
 * deleted tape disappears everywhere at once without refetching. Server
 * lists stop returning it anyway; this covers what's already on screen.
 */
const removed = new Set();
const listeners = new Set();

export function markReelRemoved(...ids) {
  ids.filter(Boolean).forEach((id) => removed.add(String(id)));
  listeners.forEach((l) => l());
}

const gone = (r) => removed.has(String(r?._id)) || (r?.localId && removed.has(String(r.localId)));

/** The list without deleted tapes. */
export const withoutRemoved = (list) => (removed.size ? list.filter((r) => !gone(r)) : list);

/** Re-renders when a tape is deleted; returns a number to use as a memo dependency. */
export function useRemovedReels() {
  const [version, bump] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    listeners.add(bump);
    return () => listeners.delete(bump);
  }, []);
  return version;
}
