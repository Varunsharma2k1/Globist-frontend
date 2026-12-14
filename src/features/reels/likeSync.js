/**
 * Sends likes to the server, availability first (like Instagram):
 *
 *  - The heart and the count change on screen INSTANTLY (the caller does
 *    that). This module only gets the server to agree, in the background.
 *  - Fast taps are merged: like → unlike → like within SEND_AFTER_MS is ONE
 *    request with the final state, and like → unlike is none at all.
 *  - One request at a time per tape, always carrying the user's LATEST
 *    choice, so replies arriving out of order can't leave the wrong state.
 *  - A network blip or server error does NOT undo the like on screen: it's
 *    retried with growing waits, and again when the app comes back to the
 *    foreground. Like/unlike are idempotent on the server (PUT/DELETE), so
 *    sending the same choice twice is harmless.
 *  - The like is only undone on screen when the server really says no
 *    (4xx: tape deleted, signed out…) or after ~2 minutes of failed tries.
 *
 * Usage (see ReelEngagementContext):
 *   const sync = createLikeSync({ send, onSaved, onRevert });
 *   sync.set(reelId, true, { liked: false, count: 41 });  // after updating the UI
 */

const SEND_AFTER_MS = 400; // taps closer together than this become one request
const RETRY_MS = [2000, 5000, 15000, 30000, 60000]; // then give up (~2 min in total)

/** A 4xx (except timeout / too-many-requests) means retrying won't help. */
const isPermanent = (err) => {
  const status = err?.response?.status;
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
};

/**
 * @param {Object} opts
 * @param {(reelId: string, liked: boolean) => Promise<{likes: number}>} opts.send
 * @param {(reelId: string, likes: number) => void} opts.onSaved - server agreed; its count
 * @param {(reelId: string, liked: boolean, count: number) => void} opts.onRevert
 *   - give up: show this (the last state the server had) again
 */
export function createLikeSync({ send, onSaved, onRevert }) {
  // reelId → { want, base, baseCount, attempt, sending, timer }
  //   want:  what the user wants now (liked or not)
  //   base:  what the server had before these taps (to go back to on give-up)
  const pending = new Map();

  function schedule(id, delayMs) {
    const p = pending.get(id);
    if (!p) return;
    clearTimeout(p.timer);
    p.timer = setTimeout(() => flush(id), delayMs);
  }

  async function flush(id) {
    const p = pending.get(id);
    if (!p || p.sending) return; // a request is already out; it re-checks when it returns

    // Tapped back to where the server already is (like → unlike): nothing to send.
    if (p.want === p.base) {
      pending.delete(id);
      return;
    }

    const want = p.want;
    p.sending = true;
    try {
      const { likes } = await send(id, want);
      p.sending = false;
      if (p.want !== want) {
        // The user tapped again while this was out: the server now has `want`,
        // so that's the new base; send the newest choice.
        p.base = want;
        p.baseCount = likes;
        schedule(id, 0);
        return;
      }
      pending.delete(id);
      onSaved(id, likes);
    } catch (err) {
      p.sending = false;
      if (isPermanent(err) || p.attempt >= RETRY_MS.length) {
        pending.delete(id);
        onRevert(id, p.base, p.baseCount);
        return;
      }
      schedule(id, RETRY_MS[p.attempt]);
      p.attempt += 1;
    }
  }

  return {
    /**
     * The user tapped. Call AFTER showing the new state on screen.
     * @param {string} id
     * @param {boolean} liked - the new state
     * @param {{liked: boolean, count: number}} before - what was shown before this tap
     */
    set(id, liked, before) {
      let p = pending.get(id);
      if (!p) {
        p = { base: before.liked, baseCount: before.count, attempt: 0, sending: false, timer: null };
        pending.set(id, p);
      }
      p.want = liked;
      p.attempt = 0; // a fresh tap gets a fresh set of retries
      schedule(id, SEND_AFTER_MS);
    },

    /** Back online / app back in the foreground: try everything waiting, now. */
    retryAll() {
      for (const id of pending.keys()) schedule(id, 0);
    },

    /** True while a tape's like hasn't reached the server yet. */
    isPending: (id) => pending.has(id),

    /** Signed out: forget everything waiting. */
    clear() {
      pending.forEach((p) => clearTimeout(p.timer));
      pending.clear();
    },
  };
}
