import { getShareTargets } from '../../api/chat';

/**
 * In-memory cache for the share sheet's "send to" list (Instagram-style):
 *
 *   - The list is loaded once and kept, so the sheet opens instantly.
 *   - It's refreshed in the background only when it's older than MAX_AGE_MS
 *     ("stale-while-revalidate": show the old list, swap in the new one).
 *   - Calls made at the same time share one request (no duplicate fetches).
 *   - Sending a tape or (un)following someone marks it stale, so the next
 *     open re-orders recent chats.
 *   - It belongs to one user: signing in as someone else starts empty.
 *
 * Lives outside React so every reel on screen shares the same copy.
 */
const MAX_AGE_MS = 60 * 1000;
export const SERVER_LIMIT = 60; // the server sends at most this many targets

let state = { userId: null, list: null, fetchedAt: 0 };
let inFlight = null; // the request currently running, if any
const listeners = new Set();

const notify = () => listeners.forEach((fn) => fn(state.list));

/** The saved list for this user, or null if there's none yet. */
export function getCached(userId) {
  return state.userId === String(userId) ? state.list : null;
}

/** True when there's no list yet, or it's older than MAX_AGE_MS. */
export function isStale(userId) {
  return !getCached(userId) || Date.now() - state.fetchedAt > MAX_AGE_MS;
}

/**
 * Fetches the list (unless a fresh one is saved and `force` is false).
 * Resolves to the list; listeners hear about the new one too.
 */
export function load(userId, { force = false } = {}) {
  const id = String(userId);
  if (state.userId !== id) state = { userId: id, list: null, fetchedAt: 0 }; // another account
  if (!force && !isStale(id)) return Promise.resolve(state.list);
  if (inFlight) return inFlight;

  inFlight = getShareTargets()
    .then((list) => {
      if (state.userId === id) {
        state = { userId: id, list, fetchedAt: Date.now() };
        notify();
      }
      return list;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

/** Warm the cache ahead of time (e.g. when the Tapes tab opens). Never throws. */
export function prefetch(userId) {
  if (userId && isStale(userId)) load(userId).catch(() => {});
}

/** Something changed (sent a tape, followed someone): refetch on next use. */
export function markStale() {
  state = { ...state, fetchedAt: 0 };
}

/** Get told whenever a new list arrives. Returns an unsubscribe function. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Filters a list by name, for instant search while typing. */
export function filterByName(list, query) {
  const q = query.trim().toLowerCase();
  return q ? list.filter((t) => t.name.toLowerCase().includes(q)) : list;
}
