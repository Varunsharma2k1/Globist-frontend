/**
 * Retrying requests through bad signal, availability first. Shared by
 * likeSync (likes) and useReelComments (posting comments).
 *
 * Only requests that are SAFE to repeat should be retried: like/unlike
 * (PUT/DELETE) and posting a comment with its clientId (the server returns
 * the same comment for the same clientId, never a duplicate).
 */

/** Waits between tries: 2 s, 5 s, 15 s, 30 s, 60 s (~2 min in total), then give up. */
export const RETRY_MS = [2000, 5000, 15000, 30000, 60000];

/**
 * A 4xx (except timeout / too-many-requests) means the server understood and
 * said no (deleted, not allowed, invalid): retrying won't help.
 * No response at all (offline, timeout) or a 5xx: worth retrying.
 */
export const isPermanent = (err) => {
  const status = err?.response?.status;
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Calls `send()` until it succeeds, waiting RETRY_MS between tries.
 * Throws the last error if the server refuses (isPermanent) or every try fails.
 * @template T
 * @param {() => Promise<T>} send
 * @returns {Promise<T>}
 */
export async function sendWithRetry(send) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await send();
    } catch (err) {
      if (isPermanent(err) || attempt >= RETRY_MS.length) throw err;
      await sleep(RETRY_MS[attempt]);
    }
  }
}
