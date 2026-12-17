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
 *   - Order is "eventually consistent": sending a tape moves those chats to
 *     the front on the phone straight away (moveToFront), and the server's
 *     exact order is fetched quietly afterwards. An open sheet never gets
 *     reshuffled under your finger (mergeKeepingOrder): new order shows on
 *     the next open.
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

/**
 * Instant search while typing, Instagram-style: keeps the targets whose
 * name contains the query, best matches first:
 *   1. the name starts with it      ("ra" → "Ravi Kumar")
 *   2. a word in the name starts with it ("ku" → "Ravi Kumar")
 *   3. it's somewhere inside        ("vi" → "Ravi Kumar")
 * Within each group the original order (recent chats first) is kept.
 */
export function filterByName(list, query) {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const rank = (name) => {
    const n = name.toLowerCase();
    if (n.startsWith(q)) return 0;
    if (n.split(/\s+/).some((word) => word.startsWith(q))) return 1;
    return n.includes(q) ? 2 : -1; // -1 = no match
  };
  return list
    .map((t, i) => ({ t, i, r: rank(t.name || '') }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.t);
}

// ── Server search (only for people beyond the saved list) ───────────────────
//
// Why it doesn't flicker: server answers are never shown "as a list" that
// replaces another. Every person the server finds goes into one pool, and
// the screen always shows filterByName(saved list + pool, query). So:
//   - typing more letters hides rows instantly (the filter, no waiting),
//   - an answer only ADDS rows that match; nothing blinks away and back,
//   - an answer that comes back late, for an older query, is harmless:
//     the filter hides whatever doesn't match what's typed now.
//
// Why it scales: no request at all while the saved list holds everyone
// (fewer than SERVER_LIMIT); a query is asked at most once; and a longer
// query whose shorter start already got a complete answer ("rav" after
// "ra" came back with < SERVER_LIMIT) needs no request either, since every
// match is already in the pool. The server itself searches with the
// database (see share.service.js), not by loading everyone.

let pool = { userId: null, byKey: new Map() }; // everyone the server has found
const asked = new Map(); // query → 'pending' | 'complete' | 'partial'
const answers = new Map(); // query → keys the server returned for it

/** Everyone the server's searches have found so far (for this user). */
export function searchPool(userId) {
  return pool.userId === String(userId) ? [...pool.byKey.values()] : [];
}

/**
 * Who the server returned for exactly this query. Needed because the
 * server also matches usernames, which the phone doesn't have: "riya.t"
 * finds Riya Sharma, whose NAME doesn't contain it, so the name filter
 * alone would hide her.
 */
export function serverMatches(userId, query) {
  if (pool.userId !== String(userId)) return [];
  const keys = answers.get(query.trim().toLowerCase()) || [];
  return keys.map((k) => pool.byKey.get(k)).filter(Boolean);
}

/** Does this query still need the server? (see "Why it scales" above) */
export function needsServerSearch(userId, query) {
  const q = query.trim().toLowerCase();
  const list = getCached(userId);
  if (!q || !list || list.length < SERVER_LIMIT) return false; // saved list holds everyone
  if (asked.has(q)) return false;
  for (const [prev, result] of asked) {
    if (result === 'complete' && q.startsWith(prev)) return false;
  }
  return true;
}

/**
 * Ask the server for `query` and add what it finds to the pool. Resolves
 * when done (never throws); the caller then redraws the grid.
 */
export function searchServer(userId, query) {
  const id = String(userId);
  const q = query.trim().toLowerCase();
  if (pool.userId !== id) {
    pool = { userId: id, byKey: new Map() };
    asked.clear();
    answers.clear();
  }
  asked.set(q, 'pending');
  return getShareTargets(q)
    .then((found) => {
      if (pool.userId !== id) return;
      found.forEach((t) => pool.byKey.set(t.key, t));
      answers.set(
        q,
        found.map((t) => t.key)
      );
      asked.set(q, found.length < SERVER_LIMIT ? 'complete' : 'partial');
    })
    .catch(() => asked.delete(q)); // failed: may be asked again
}

/**
 * You just sent a tape to these targets: put them first in the saved list
 * (most recent on top), like the server will. No request, no waiting; the
 * real order is fetched later and quietly replaces this guess.
 */
export function moveToFront(userId, sentTo) {
  if (!sentTo?.length || state.userId !== String(userId) || !state.list) return;
  const sentKeys = new Set(sentTo.map((t) => t.key));
  state = {
    ...state,
    list: [...sentTo, ...state.list.filter((t) => !sentKeys.has(t.key))],
  };
  notify();
}

/**
 * For a sheet that's open: take what's new from `incoming` without moving
 * anything you can already see. Rows already shown keep their place (their
 * name/picture is updated); people not shown yet are added at the end.
 * The full new order appears the next time the sheet opens.
 */
export function mergeKeepingOrder(current, incoming) {
  if (!current?.length) return incoming;
  const byKey = new Map(incoming.map((t) => [t.key, t]));
  // A person shown as "u:<id>" (no chat yet) can come back as "c:<id>"
  // once you've messaged them: same person, so don't add them twice.
  const shownPeople = new Set(
    current.filter((t) => !t.isGroup && t.userId).map((t) => String(t.userId))
  );
  const shownKeys = new Set(current.map((t) => t.key));
  const kept = current.map((t) => byKey.get(t.key) || t);
  const added = incoming.filter(
    (t) => !shownKeys.has(t.key) && !(t.userId && !t.isGroup && shownPeople.has(String(t.userId)))
  );
  return [...kept, ...added];
}
