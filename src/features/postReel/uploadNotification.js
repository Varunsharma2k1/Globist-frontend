import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getUploadState, subscribeUpload, retryUpload } from './uploadQueue';

/**
 * The upload's notification in the phone's status bar, like Instagram's
 * "Posting…": pull down the notification shade and it's there, filling up,
 * even with the app in the background.
 *
 * It's a second view of the upload store (uploadQueue.js), just like the
 * banner: it subscribes, and turns each state into one notification.
 *
 *   uploading   "Posting your tape"   ▰▰▰▰▱▱▱▱▱▱  42%      (can't swipe it away)
 *   processing  "Finishing up…"                            (can't swipe it away)
 *   done        "Your tape is posted!"                     (gone after 5 s)
 *   failed      "Couldn't post your tape · Tap to retry"   (tap = Retry)
 *
 * Built to cope with many updates:
 *   - ONE notification, always the same id, updated in place: never a pile.
 *   - Throttled: at most one update per second, and only when the progress
 *     moved 5 % or the status changed. The upload reports progress many
 *     times a second; Android silently drops updates from apps that post
 *     more than ~5 a second, which would leave the bar stuck.
 *   - Updates go out one after another (a chain), so a slow older update can
 *     never land after a newer one and show an old number.
 *   - A quiet channel (no sound, no vibration, no pop-up), since the banner
 *     inside the app already shows it.
 *   - Everything fails quietly: no permission, or no notifications at all,
 *     just means the banner is the only progress you see.
 *
 * Local notifications work in Expo Go (only push ones don't). There the
 * notification shows Expo Go's icon; a real build shows TripTape's.
 */

const ID = 'reel-upload';
const KIND = 'reel-upload';
const CHANNEL = 'uploads';
const MIN_GAP_MS = 1000;
const MIN_STEP = 0.05;
const DONE_VISIBLE_MS = 5000;
const BAR_CELLS = 10;

let shown = null; // what's in the status bar now: { status, progress, waiting }
let lastAt = 0;
let throttleTimer = null;
let doneTimer = null;
let permission = null; // promise of true/false, asked once, when the first upload starts
let chain = Promise.resolve();

/** "▰▰▰▰▱▱▱▱▱▱  42%" — Android notifications can't draw a real bar from Expo. */
function progressText(progress) {
  const filled = Math.round(progress * BAR_CELLS);
  return `${'▰'.repeat(filled)}${'▱'.repeat(BAR_CELLS - filled)}  ${Math.round(progress * 100)}%`;
}

const more = (waiting) => (waiting ? ` · ${waiting} more waiting` : '');

/** The notification for an upload state (null = none). */
function contentFor({ status, progress, message, waiting }) {
  const data = { kind: KIND };
  switch (status) {
    case 'uploading':
      return {
        title: 'Posting your tape',
        body: progressText(progress) + more(waiting),
        sticky: true,
        autoDismiss: false,
        data,
      };
    case 'processing':
      return {
        title: 'Finishing up…',
        body: `Getting your tape ready to play${more(waiting)}`,
        sticky: true,
        autoDismiss: false,
        data,
      };
    case 'done':
      return {
        title: 'Your tape is posted!',
        body: message || 'It shows in the feed now.',
        sticky: false,
        data,
      };
    case 'failed':
      return {
        title: "Couldn't post your tape",
        body: 'Tap to try again',
        sticky: false,
        data: { ...data, action: 'retry' },
      };
    default:
      return null;
  }
}

async function askPermission() {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Queue one update to the status bar (null = remove it). */
function send(content) {
  chain = chain
    .then(async () => {
      if (!content) return Notifications.dismissNotificationAsync(ID);
      if (!(await permission)) return undefined;
      return Notifications.scheduleNotificationAsync({
        identifier: ID, // same id = update in place
        content,
        trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null, // now
      });
    })
    .catch(() => {}); // never let a notification problem touch the upload
}

function show(state) {
  shown = { status: state.status, progress: state.progress, waiting: state.waiting };
  lastAt = Date.now();
  send(contentFor(state));
}

function clearShown() {
  clearTimeout(throttleTimer);
  throttleTimer = null;
  if (shown) send(null);
  shown = null;
}

/** Called on every change in the upload store. */
function onUploadChange() {
  const state = getUploadState();

  if (state.status === 'idle') {
    // A finished one is removed by its own timer (below); anything else now.
    if (shown?.status !== 'done') clearShown();
    return;
  }

  if (state.status === 'uploading' && !permission) permission = askPermission();

  const changed = !shown || shown.status !== state.status || shown.waiting !== state.waiting;
  if (changed) {
    clearTimeout(doneTimer);
    show(state);
    if (state.status === 'done') doneTimer = setTimeout(clearShown, DONE_VISIBLE_MS);
    return;
  }

  // Same status: only the progress can have moved. Throttle it.
  if (state.status !== 'uploading' || Math.abs(state.progress - shown.progress) < MIN_STEP) return;
  const wait = MIN_GAP_MS - (Date.now() - lastAt);
  if (wait <= 0) {
    show(state);
  } else if (!throttleTimer) {
    throttleTimer = setTimeout(() => {
      throttleTimer = null;
      const latest = getUploadState(); // the newest progress, not the one that set the timer
      if (latest.status === 'uploading') show(latest);
    }, wait);
  }
}

let started = false;

/**
 * Call once at startup (App.js). Sets up the quiet channel, how upload
 * notifications show while the app is open, and "tap to retry".
 */
export function startUploadNotifications() {
  if (started) return;
  started = true;
  try {
    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Uploads',
        description: 'Progress while your tapes are posting',
        importance: Notifications.AndroidImportance.LOW, // status bar + shade, no sound or pop-up
        sound: null,
        vibrationPattern: null,
        enableVibrate: false,
        showBadge: false,
      }).catch(() => {});
    }

    // With the app open: list it in the shade, but no pop-up and no sound
    // (the banner is already on screen). Other notifications show normally.
    Notifications.setNotificationHandler({
      handleNotification: async (n) => {
        const upload = n.request.content.data?.kind === KIND;
        return {
          shouldShowBanner: !upload,
          shouldShowList: true,
          shouldPlaySound: !upload,
          shouldSetBadge: false,
        };
      },
    });

    // Tapping "Couldn't post your tape" opens the app and retries.
    Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data?.kind === KIND && data.action === 'retry') retryUpload();
    });

    subscribeUpload(onUploadChange);
  } catch {
    // No notifications on this device or build: the banner still works.
  }
}

// For tests.
export const _internal = { contentFor, progressText };
