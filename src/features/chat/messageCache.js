import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMessages } from '../../api/chat';

/**
 * Keeps the latest messages of your recent chats on the phone, so a chat
 * opens instantly, like Instagram:
 *
 *   app opens / inbox loads → prefetchRecent(): chats with a message in the
 *                             last week get their latest page downloaded
 *   you tap a chat          → the thread shows the saved messages at once
 *                             (getCached) and refreshes in the background
 *   a message arrives       → addMessage() keeps the saved copy up to date
 *
 * Older chats (last message more than a week ago) aren't downloaded ahead
 * of time: they load when you open them, as before (unless you opened them
 * recently, then they're still saved).
 *
 * Saved to disk (AsyncStorage), so chats are instant even right after the
 * app starts. Only for one account: signing out deletes it (clear()), and
 * a different account never reads another's copy.
 *
 * Messages are stored newest-first, the same order the thread screen uses.
 */

const STORAGE_KEY = 'chat:messageCache:v1';
export const PAGE = 30; // messages kept per chat (= one page from the server)
const MAX_CHATS = 25; // chats kept; the least recently used are dropped
const RECENT_MS = 7 * 24 * 60 * 60 * 1000; // "recent" = a message in the last week
const PREFETCH_MAX = 10; // chats downloaded ahead of time, at most
const SAVE_DELAY_MS = 1000; // group many changes into one disk write

// conversation id → { messages (newest-first), hasMore, usedAt }
let chats = new Map();
let ownerId = null; // the user this cache belongs to
let saveTimer = null;
const inFlight = new Map(); // conversation id → running request (no duplicate fetches)

const id = (v) => (v == null ? null : String(v));
const newestAt = (entry) => {
  const t = entry?.messages?.[0]?.createdAt;
  return t ? new Date(t).getTime() : 0;
};

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!ownerId) return;
    const data = { userId: ownerId, chats: [...chats.entries()] };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, SAVE_DELAY_MS);
}

/** Drop the least recently used chats beyond MAX_CHATS. */
function trim() {
  if (chats.size <= MAX_CHATS) return;
  const byUse = [...chats.entries()].sort((a, b) => b[1].usedAt - a[1].usedAt);
  chats = new Map(byUse.slice(0, MAX_CHATS));
}

/**
 * Load the saved copy from disk for this user. Call once when they're
 * signed in (ChatProvider does). A copy saved by another account is ignored.
 */
export async function hydrate(userId) {
  const uid = id(userId);
  if (ownerId === uid) return;
  ownerId = uid;
  chats = new Map();
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (data?.userId === uid && Array.isArray(data.chats) && ownerId === uid) {
      // Keep anything that arrived while we were reading the disk.
      chats = new Map([...data.chats, ...chats]);
    }
  } catch {
    // Unreadable copy: start empty, it's only a cache.
  }
}

/** Signed out: forget everything, on disk too. */
export function clear() {
  clearTimeout(saveTimer);
  chats = new Map();
  ownerId = null;
  inFlight.clear();
  AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
}

/** Saved messages for a chat (newest-first) and hasMore, or null if none. */
export function getCached(conversationId) {
  const entry = chats.get(id(conversationId));
  if (!entry) return null;
  entry.usedAt = Date.now();
  return { messages: entry.messages, hasMore: entry.hasMore };
}

/**
 * Save a chat's latest messages (newest-first). Messages still sending or
 * failed (they have a `status`) aren't saved: they belong to the open screen.
 */
export function setCached(conversationId, messages, hasMore) {
  const cid = id(conversationId);
  if (!cid || !ownerId) return;
  const saved = messages.filter((m) => !m.status);
  if (!saved.length) return;
  const kept = saved.slice(0, PAGE);
  chats.set(cid, {
    messages: kept,
    // We kept fewer than we had, so there's more on the server.
    hasMore: Boolean(hasMore) || saved.length > PAGE,
    usedAt: Date.now(),
  });
  trim();
  scheduleSave();
}

/** A new message arrived (socket): add it to that chat's saved copy, if there is one. */
export function addMessage(message) {
  const cid = id(message?.conversation);
  const entry = cid && chats.get(cid);
  if (!entry) return; // not saved: it'll be fetched when the chat is opened
  if (entry.messages.some((m) => id(m._id) === id(message._id))) return;
  setCached(cid, [message, ...entry.messages], entry.hasMore);
}

/**
 * Download one chat's latest page into the cache. Resolves when done;
 * never throws. Calls made at the same time share one request.
 */
export function prefetch(conversationId) {
  const cid = id(conversationId);
  if (!cid || !ownerId) return Promise.resolve();
  if (inFlight.has(cid)) return inFlight.get(cid);
  const owner = ownerId;
  const request = getMessages(cid, { limit: PAGE })
    .then((res) => {
      if (ownerId !== owner) return; // signed out meanwhile
      // The server sends oldest-first; we keep newest-first.
      setCached(cid, res.messages.slice().reverse(), res.hasMore);
    })
    .catch(() => {})
    .finally(() => inFlight.delete(cid));
  inFlight.set(cid, request);
  return request;
}

/** The download running for this chat right now (a promise), or null. */
export function pendingPrefetch(conversationId) {
  return inFlight.get(id(conversationId)) || null;
}

/**
 * Download the chats you're most likely to open: those with a message in
 * the last week whose saved copy is missing or out of date. At most
 * PREFETCH_MAX, two at a time, so it doesn't compete with the rest of the
 * app for the network.
 * @param {Array} conversations  the inbox list (newest first)
 */
export async function prefetchRecent(conversations) {
  const now = Date.now();
  const todo = (conversations || [])
    .filter((c) => {
      const last = c.lastMessage?.createdAt ? new Date(c.lastMessage.createdAt).getTime() : 0;
      if (!last || now - last > RECENT_MS) return false; // no messages, or older than a week
      return newestAt(chats.get(id(c._id))) < last; // missing or out of date
    })
    .slice(0, PREFETCH_MAX)
    .map((c) => c._id);

  const worker = async () => {
    while (todo.length) await prefetch(todo.shift());
  };
  await Promise.all([worker(), worker()]);
}
