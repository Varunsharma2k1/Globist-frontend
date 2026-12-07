import { useSyncExternalStore } from 'react';
import * as VideoThumbnails from 'expo-video-thumbnails';

/**
 * The reel that's uploading in the background, Instagram-style.
 *
 * Posting a tape no longer keeps you on the Post screen until it's done:
 * the screen hands the work to `startReelUpload`, goes to Home, and
 * UploadProgressBanner (mounted once over the whole app) shows how far it
 * has got. This file is that shared state. It lives outside React on
 * purpose, so the upload keeps going after the Post screen closes.
 *
 * Status goes:  uploading (0 → 100 %) → processing → done
 *                                      ↘ failed (with a Retry)
 *
 * Usage:
 *   startReelUpload({ videoUri, run: ({ onStage, onProgress }) => publish(...) })
 *   const upload = useReelUpload();   // in a component: re-renders on changes
 */

const IDLE = { status: 'idle', progress: 0, thumbnailUri: null, message: null };
const DONE_VISIBLE_MS = 3000; // "Posted!" stays up this long, then the banner hides

let state = IDLE;
let lastJob = null; // kept for Retry
let hideTimer = null;
const listeners = new Set();

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}

/** True while a reel is still on its way (so a second one can't start). */
export const isUploading = () => state.status === 'uploading' || state.status === 'processing';

/**
 * Starts uploading in the background. Returns straight away; doesn't throw.
 * @param {Object} job
 * @param {string} job.videoUri - local file, for the banner's little preview
 * @param {(cb: { onStage: Function, onProgress: Function }) => Promise<string|void>} job.run
 *   does the actual work; may return the message to show when it's done
 */
export function startReelUpload(job) {
  lastJob = job;
  clearTimeout(hideTimer);
  setState({ ...IDLE, status: 'uploading' });

  // A frame from the video for the banner (like Instagram's tiny preview).
  // Not needed for the upload, so a failure here is ignored.
  VideoThumbnails.getThumbnailAsync(job.videoUri, { time: 0 })
    .then(({ uri }) => setState({ thumbnailUri: uri }))
    .catch(() => {});

  const onProgress = (fraction) => setState({ progress: Math.min(Math.max(fraction, 0), 1) });
  const onStage = (stage) => {
    // Once the file is sent, the server still has to prepare the video.
    if (stage === 'processing' || stage === 'ready') setState({ status: 'processing', progress: 1 });
  };

  job
    .run({ onStage, onProgress })
    .then((message) => {
      setState({ status: 'done', progress: 1, message: message || 'Your tape is posted!' });
      hideTimer = setTimeout(dismissUpload, DONE_VISIBLE_MS);
    })
    .catch((error) => {
      setState({ status: 'failed', message: error?.message || "Couldn't post your tape." });
    });
}

/** Tries the last upload again, from the start. */
export function retryUpload() {
  if (lastJob) startReelUpload(lastJob);
}

/** Hides the banner (after "done", or when the user closes a failed one). */
export function dismissUpload() {
  clearTimeout(hideTimer);
  lastJob = null;
  setState(IDLE);
}

/** React hook: the current upload state; the component re-renders when it changes. */
export function useReelUpload() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state
  );
}
