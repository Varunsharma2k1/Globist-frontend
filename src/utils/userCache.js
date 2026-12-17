import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Small lists that belong to the signed-in account (the inbox's chat list,
 * notifications, joined communities), kept on the phone so the screens
 * showing them open instantly, like Instagram:
 *
 *   app opens → loadUserCaches(userId): every saved list is read from disk
 *               into memory, in one go
 *   a screen  → peekUserCache(name, userId): the saved list, right away
 *               (no waiting), then it refreshes from the server as usual
 *               and saves the new list with writeUserCache()
 *   sign out  → clearUserCaches(): all of it is deleted
 *
 * Each list is saved with the id of its account, so one account never sees
 * another's. Disk writes are grouped (one per list per second at most).
 */

const PREFIX = 'userCache:';
const SAVE_DELAY_MS = 1000;

const memory = new Map(); // name → { userId, data }
const saveTimers = new Map(); // name → timer
let loading = null; // the running loadUserCaches() promise
let loadedFor = null; // the user whose lists are in memory

/** Read every saved list for this user into memory. Safe to call often. */
export function loadUserCaches(userId) {
  const uid = String(userId);
  if (loadedFor === uid && loading) return loading;
  loadedFor = uid;
  loading = AsyncStorage.getAllKeys()
    .then((keys) => AsyncStorage.multiGet(keys.filter((k) => k.startsWith(PREFIX))))
    .then((pairs) => {
      pairs.forEach(([key, raw]) => {
        const name = key.slice(PREFIX.length);
        try {
          const saved = JSON.parse(raw);
          // Another account's list, or already newer in memory: skip.
          if (saved?.userId === uid && memory.get(name)?.userId !== uid) {
            memory.set(name, { userId: uid, data: saved.data });
          }
        } catch {
          // Unreadable: ignore, the screen just loads from the server.
        }
      });
    })
    .catch(() => {});
  return loading;
}

/** The saved list `name` for this user, or null. Never waits. */
export function peekUserCache(name, userId) {
  const entry = memory.get(name);
  return entry && userId && entry.userId === String(userId) ? entry.data : null;
}

/** Save the latest list `name` for this user (memory now, disk shortly after). */
export function writeUserCache(name, userId, data) {
  if (!userId) return;
  const uid = String(userId);
  memory.set(name, { userId: uid, data });
  clearTimeout(saveTimers.get(name));
  saveTimers.set(
    name,
    setTimeout(() => {
      AsyncStorage.setItem(PREFIX + name, JSON.stringify({ userId: uid, data })).catch(() => {});
    }, SAVE_DELAY_MS)
  );
}

/** Signed out: delete every saved list, in memory and on disk. */
export function clearUserCaches() {
  saveTimers.forEach(clearTimeout);
  saveTimers.clear();
  memory.clear();
  loading = null;
  loadedFor = null;
  AsyncStorage.getAllKeys()
    .then((keys) => AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(PREFIX))))
    .catch(() => {});
}
