import { AppState } from 'react-native';
import client from './client';

/**
 * View counting, batched (HLD flow A, step 6).
 *
 * Sending one request per view would mean one request every few seconds per
 * user. Instead, views are collected here and sent together every 10 s
 * (POST /engagement/batch { views: [reelId, …] }). The server adds them up in
 * Redis and writes the totals to the database once a minute.
 *
 * Usage: recordView(reel._id) when a tape has been watched for a moment.
 */
const FLUSH_EVERY_MS = 10 * 1000;
const MAX_PER_REQUEST = 200; // the server accepts at most 200 ids per call

let pending = [];
let timer = null;

const isServerId = (id) => /^[a-f0-9]{24}$/.test(String(id || ''));

async function flush() {
  timer = null;
  if (!pending.length) return;
  const batch = pending.slice(0, MAX_PER_REQUEST);
  pending = pending.slice(MAX_PER_REQUEST);
  try {
    await client.post('/engagement/batch', { views: batch });
  } catch {
    // Views are nice-to-have: if the network is down, drop them rather
    // than letting the queue grow forever.
  }
  if (pending.length) schedule();
}

function schedule() {
  if (!timer) timer = setTimeout(flush, FLUSH_EVERY_MS);
}

/** Count one view of a tape. Unsaved / on-device tapes (no server id) are ignored. */
export function recordView(reelId) {
  if (!isServerId(reelId)) return;
  pending.push(String(reelId));
  schedule();
}

// Send what we have when the app goes to the background, so views from the
// last few seconds aren't lost if the OS closes the app.
AppState.addEventListener('change', (state) => {
  if (state !== 'active' && pending.length) {
    clearTimeout(timer);
    flush();
  }
});
