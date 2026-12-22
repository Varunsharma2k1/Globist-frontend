import { useSyncExternalStore } from 'react';
import * as VideoThumbnails from 'expo-video-thumbnails';

/**
 * The reels uploading in the background, Instagram-style.
 *
 * Posting a tape doesn't keep you on the Post screen until it's done: the
 * screen hands the work to `startReelUpload`, goes to Home, and the upload
 * carries on here. Two things show its progress, both reading this store:
 *
 *   - UploadProgressBanner: the strip at the top of the app
 *   - uploadNotification:   the notification in the phone's status bar
 *
 * It lives outside React on purpose, so the upload keeps going after the
 * Post screen closes.
 *
 * A QUEUE, so you can post several tapes in a row: one uploads at a time
 * (sharing the connection would make each one slower), the rest wait their
 * turn, at most MAX_WAITING of them. If one fails, the queue pauses on it
 * until you tap Retry or close it, so a failure is never missed.
 *
 * Status of the one in front:
 *   uploading (0 → 100 %) → processing → done → (next one, or idle)
 *                                      ↘ failed (Retry / close → next one)
 *
 * Usage:
 *   startReelUpload({ videoUri, run: ({ onStage, onProgress }) => publish(...) })
 *   const upload = useReelUpload();   // in a component: re-renders on changes
 */

// bannerHidden: the user swiped the banner away (the upload and the
// status-bar notification carry on). A new upload or a failure shows it again.
const IDLE = {
  status: 'idle',
  progress: 0,
  thumbnailUri: null,
  message: null,
  waiting: 0,
  bannerHidden: false,
};
const DONE_VISIBLE_MS = 3000; // "Posted!" stays up this long when nothing else is waiting
const NEXT_AFTER_MS = 1200; // …and this long when the next tape is waiting
export const MAX_WAITING = 5;

let state = IDLE;
let current = null; // the job in front (kept for Retry)
const waiting = []; // jobs not started yet, oldest first
let runId = 0; // which run's callbacks still count (older ones are ignored)
let hideTimer = null;
const listeners = new Set();

function setState(patch) {
  state = { ...state, ...patch, waiting: waiting.length };
  listeners.forEach((fn) => fn());
}

const busy = () => state.status !== 'idle';

/** Starts the job at the front. */
function run(job) {
  const id = ++runId;
  const live = () => id === runId; // false once Retry or the next job took over
  current = job;
  clearTimeout(hideTimer);
  setState({ ...IDLE, status: 'uploading' });

  // A frame from the video for the banner (like Instagram's tiny preview).
  // Not needed for the upload, so a failure here is ignored.
  VideoThumbnails.getThumbnailAsync(job.videoUri, { time: 0 })
    .then(({ uri }) => live() && setState({ thumbnailUri: uri }))
    .catch(() => {});

  const onProgress = (fraction) => {
    if (live()) setState({ progress: Math.min(Math.max(fraction, 0), 1) });
  };
  const onStage = (stage) => {
    // Once the file is sent, the server still has to prepare the video.
    if (live() && (stage === 'processing' || stage === 'ready')) {
      setState({ status: 'processing', progress: 1 });
    }
  };

  job
    .run({ onStage, onProgress })
    .then((message) => {
      if (!live()) return;
      setState({ status: 'done', progress: 1, message: message || 'Your tape is posted!' });
      hideTimer = setTimeout(next, waiting.length ? NEXT_AFTER_MS : DONE_VISIBLE_MS);
    })
    .catch((error) => {
      if (live()) {
        // bannerHidden: false = a failure always shows, even if the banner was swiped away.
        setState({
          status: 'failed',
          message: error?.message || "Couldn't post your tape.",
          bannerHidden: false,
        });
      }
    });
}

/** The front job is finished (or closed): start the next one, or go idle. */
function next() {
  clearTimeout(hideTimer);
  current = null;
  runId += 1;
  if (waiting.length) run(waiting.shift());
  else setState(IDLE);
}

/** True while there's room for one more tape in the queue. */
export const canQueueUpload = () => waiting.length < MAX_WAITING;

/**
 * Adds a tape to the queue; it starts now if nothing else is uploading.
 * Returns straight away; doesn't throw.
 * @param {Object} job
 * @param {string} job.videoUri - local file, for the little preview
 * @param {(cb: { onStage: Function, onProgress: Function }) => Promise<string|void>} job.run
 *   does the actual work; may return the message to show when it's done
 */
export function startReelUpload(job) {
  if (busy()) {
    waiting.push(job);
    setState({}); // the "N more waiting" count changed
  } else {
    run(job);
  }
}

/** Tries the failed upload again, from the start. */
export function retryUpload() {
  if (current && state.status === 'failed') run(current);
}

/** Closes a failed upload (or a finished one), and moves on to the next. */
export function dismissUpload() {
  if (state.status === 'failed' || state.status === 'done') next();
}

/**
 * The user swiped the banner away. A finished or failed upload is closed
 * (like the ✕); one still going just hides its banner and carries on (the
 * status-bar notification still shows it).
 */
export function swipeAwayUpload() {
  if (state.status === 'failed' || state.status === 'done') next();
  else if (busy()) setState({ bannerHidden: true });
}

/** For code outside React (the status-bar notification). */
export const getUploadState = () => state;
export function subscribeUpload(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** React hook: the current upload state; the component re-renders when it changes. */
export function useReelUpload() {
  return useSyncExternalStore(subscribeUpload, getUploadState);
}
