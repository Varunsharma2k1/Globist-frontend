/**
 * Helpers for lists loaded one page at a time with a cursor (chats,
 * notifications, community posts…; the server side is shared/cursor.js).
 *
 * Every paged list in the app does the same two things:
 *
 *   appendPage(list, nextPage)  you scrolled near the end: add the next
 *                               page below, skipping anything already shown
 *
 *   refreshFirstPage(list, freshFirstPage, { loadedMore })
 *                               pull-to-refresh / a timer / the screen
 *                               opened again: take the newest page from
 *                               the server WITHOUT throwing away the older
 *                               pages you've already scrolled through
 */

const keyOf = (item) => String(item._id ?? item.id);

/** `list` + the items of `next` that aren't in it yet, in order. */
export function appendPage(list, next) {
  const have = new Set(list.map(keyOf));
  return [...list, ...next.filter((item) => !have.has(keyOf(item)))];
}

/**
 * Put a freshly loaded FIRST page into a list.
 *
 * - Only one page loaded so far (`loadedMore` false): the fresh page simply
 *   replaces it (so anything deleted on the server disappears too).
 * - More pages loaded: the fresh page goes on top (its copies win: newer
 *   counts, read state…) and the older items you'd scrolled to stay below,
 *   so the list doesn't shrink under your thumb. Sorted by `sortValue`,
 *   newest first, since items can move up (a chat with a new message).
 *
 * @param {Array} list        what's shown now
 * @param {Array} fresh       the first page, just loaded
 * @param {object} opts
 * @param {boolean} opts.loadedMore       have older pages been loaded?
 * @param {(item) => number} [opts.sortValue]  newest = biggest (a timestamp)
 */
export function refreshFirstPage(list, fresh, { loadedMore, sortValue } = {}) {
  if (!loadedMore) return fresh;
  const freshKeys = new Set(fresh.map(keyOf));
  const merged = [...fresh, ...list.filter((item) => !freshKeys.has(keyOf(item)))];
  return sortValue ? merged.sort((a, b) => sortValue(b) - sortValue(a)) : merged;
}

/** A date field as a number, for sortValue (missing → 0, i.e. last). */
export const timeOf = (value) => (value ? new Date(value).getTime() : 0);
