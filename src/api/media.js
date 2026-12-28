import {
  uploadAsync,
  createUploadTask,
  FileSystemUploadType,
  getInfoAsync,
} from 'expo-file-system/legacy';
import { requireOptionalNativeModule } from 'expo';
import client from './client';
import { absoluteMediaUrl } from '../utils/mediaUrl';
import { sendWithRetry } from '../features/reels/retry';

/**
 * Reel upload pipeline (server: /api/media, see server/docs/ARCHITECTURE.md):
 *
 *   1. ask the API for a presigned upload URL
 *   2. stream the file from disk straight to Cloudflare R2 (never via our API)
 *   3. register the reel -> it starts as 'processing'
 *   4. poll until the transcode worker marks it 'ready' (HLS on the CDN)
 */

const POLL_MS = 2000;
const POLL_TIMEOUT_MS = 3 * 60 * 1000;
const SUPPORTED = ['video/mp4', 'video/quicktime'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** iOS picks .mov, Android usually .mp4; anything else is sent as mp4. */
export const reelContentType = (mimeType) =>
  SUPPORTED.includes(mimeType) ? mimeType : 'video/mp4';

async function getUploadUrl(contentType) {
  const { data } = await client.post('/media/upload-url', { contentType });
  return data; // { uploadUrl, method, headers, key }
}

/**
 * Sends the file and reports how much has gone so far.
 * @param {(fraction: number) => void} [onProgress] - 0 → 1, called as bytes are sent
 */
async function putFile(fileUri, { uploadUrl, headers }, onProgress) {
  // An upload "task" (instead of a plain uploadAsync) lets us listen to
  // progress: the callback gets bytes sent / total bytes as it goes.
  const task = createUploadTask(
    absoluteMediaUrl(uploadUrl),
    fileUri,
    {
      httpMethod: 'PUT',
      uploadType: FileSystemUploadType.BINARY_CONTENT,
      headers,
      sessionType: 1, // background session on iOS; ignored on Android
    },
    ({ totalBytesSent, totalBytesExpectedToSend }) => {
      if (totalBytesExpectedToSend > 0) onProgress?.(totalBytesSent / totalBytesExpectedToSend);
    }
  );
  const res = await task.uploadAsync();
  if (!res || res.status < 200 || res.status >= 300) {
    throw new Error(`Upload failed (${res.status})`);
  }
  onProgress?.(1);
}

/**
 * Step 3, retried through bad signal (2 s, 5 s, 15 s… see reels/retry.js).
 * Safe to repeat: the server makes at most one tape per uploaded file, so if
 * it saved the tape but the reply got lost, the retry returns that SAME tape
 * (no duplicate post, and no uploading the whole video again).
 */
async function registerReel(key, details) {
  const { data } = await sendWithRetry(() => client.post('/media/reels', { key, ...details }));
  return data; // reel with status 'processing'
}

async function waitUntilReady(reelId, onStatus) {
  const started = Date.now();
  while (Date.now() - started < POLL_TIMEOUT_MS) {
    const { data } = await client.get(`/media/reels/${reelId}/status`);
    onStatus?.(data.status);
    if (data.status === 'ready') return data;
    if (data.status === 'failed')
      throw new Error('We could not process this video. Try another one.');
    await sleep(POLL_MS);
  }
  // Still processing: the reel appears in the feed by itself once it's done.
  return { status: 'processing' };
}

/**
 * Full flow. Returns the ready reel ({ _id, status, mediaUrl, hlsUrl, thumbnailUrl }).
 * @param {{ uri: string, mimeType?: string }} file
 * @param {Object} details caption, location, imageType, agencyId, bookingId, isAffiliate, tags
 * @param {(stage: 'uploading'|'processing'|'ready') => void} [onStage]
 * @param {(fraction: number) => void} [onProgress] - upload progress, 0 → 1
 */
export async function publishReel(file, details, onStage, onProgress) {
  const contentType = reelContentType(file.mimeType);
  onStage?.('uploading');
  const target = await getUploadUrl(contentType);
  await putFile(file.uri, target, onProgress);
  const reel = await registerReel(target.key, details);
  onStage?.('processing');
  const status = await waitUntilReady(reel._id);
  if (status.status === 'ready') onStage?.('ready');
  return { ...reel, ...status };
}

const AVATAR_SIZE = 512;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Shrinks the photo to 512 px JPEG (≈50–100 KB) when the app build includes
 * expo-image-manipulator. A build made before that package was added doesn't,
 * and importing it there throws — so check first and fall back to the picked
 * (already cropped and compressed) file.
 */
async function shrinkAvatar(asset) {
  return shrinkImage(asset, AVATAR_SIZE);
}

async function shrinkImage({ uri, mimeType }, width) {
  if (!requireOptionalNativeModule('ExpoImageManipulator')) {
    return { uri, contentType: mimeType || 'image/jpeg' };
  }
  const { ImageManipulator, SaveFormat } = require('expo-image-manipulator');
  const rendered = await ImageManipulator.manipulate(uri).resize({ width }).renderAsync();
  const small = await rendered.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  return { uri: small.uri, contentType: 'image/jpeg', width: small.width, height: small.height };
}

/**
 * Profile photo: upload straight to R2 with a size-locked presigned URL and
 * return the public URL to save on the profile.
 * @param {{ uri: string, mimeType?: string }} asset - picked, square-cropped image
 * @returns {Promise<string>} public avatar URL
 */
export async function uploadAvatar(asset) {
  const file = await shrinkAvatar(asset);
  const { size } = await getInfoAsync(file.uri);
  if (!AVATAR_TYPES.includes(file.contentType) || size > AVATAR_MAX_BYTES) {
    throw new Error('Pick a JPEG or PNG photo under 5 MB.');
  }
  const { data: target } = await client.post('/media/avatar-upload-url', {
    contentType: file.contentType,
    size,
  });
  const res = await uploadAsync(absoluteMediaUrl(target.uploadUrl), file.uri, {
    httpMethod: 'PUT',
    uploadType: FileSystemUploadType.BINARY_CONTENT,
    headers: target.headers,
  });
  if (res.status < 200 || res.status >= 300) throw new Error(`Upload failed (${res.status})`);
  return target.publicUrl;
}

const PHOTO_WIDTH = 1600; // sharp on any phone, ~200–400 KB as JPEG
const PHOTO_MAX_BYTES = 8 * 1024 * 1024;

/**
 * Shrinks a picked photo on the phone, then uploads it straight to R2 with a
 * size-locked presigned URL from `endpoint`. Returns its public URL.
 */
async function uploadPhoto(asset, endpoint) {
  const file = await shrinkImage(asset, PHOTO_WIDTH);
  const { size } = await getInfoAsync(file.uri);
  if (!AVATAR_TYPES.includes(file.contentType) || size > PHOTO_MAX_BYTES) {
    throw new Error('Pick JPEG or PNG photos under 8 MB.');
  }
  const { data: target } = await client.post(endpoint, { contentType: file.contentType, size });
  const res = await uploadAsync(absoluteMediaUrl(target.uploadUrl), file.uri, {
    httpMethod: 'PUT',
    uploadType: FileSystemUploadType.BINARY_CONTENT,
    headers: target.headers,
  });
  if (res.status < 200 || res.status >= 300) throw new Error(`Upload failed (${res.status})`);
  return target.publicUrl;
}

/** A photo for one of the agency's trips. Returns the URL to save on the trip. */
export const uploadTripPhoto = (asset) => uploadPhoto(asset, '/media/trip-photo-upload-url');

/** A photo for a community post (up to 4). Returns the URL to send with the post. */
export const uploadPostPhoto = (asset) => uploadPhoto(asset, '/media/post-photo-upload-url');

const CHAT_PHOTO_MAX_BYTES = 10 * 1024 * 1024;

const PROOF_MAX_BYTES = 8 * 1024 * 1024;

/**
 * The "I've paid" screenshot: shrunk, then uploaded to the PRIVATE bucket.
 * Returns the key to send with mark-paid; only the booker and that agency
 * ever get an expiring link to it.
 */
export async function uploadPaymentProof(asset) {
  const file = await shrinkImage(asset, Math.min(PHOTO_WIDTH, asset.width || PHOTO_WIDTH));
  const { size } = await getInfoAsync(file.uri);
  if (!AVATAR_TYPES.includes(file.contentType) || !size || size > PROOF_MAX_BYTES) {
    throw new Error('Pick a JPEG or PNG screenshot under 8 MB.');
  }
  const { data: target } = await client.post('/media/payment-proof-upload-url', {
    contentType: file.contentType,
    size,
  });
  const res = await uploadAsync(absoluteMediaUrl(target.uploadUrl), file.uri, {
    httpMethod: 'PUT',
    uploadType: FileSystemUploadType.BINARY_CONTENT,
    headers: target.headers,
  });
  if (res.status < 200 || res.status >= 300) throw new Error(`Upload failed (${res.status})`);
  return target.key;
}

/**
 * A photo for a chat: shrunk on the phone (never upscaled), then uploaded
 * straight to the PRIVATE bucket with a size-locked presigned URL. Returns
 * { key, width, height } to send with the message; the server hands everyone
 * in the chat an expiring link (photos are never on the public CDN).
 */
export async function uploadChatPhoto(asset) {
  const file = await shrinkImage(asset, Math.min(PHOTO_WIDTH, asset.width || PHOTO_WIDTH));
  const { size } = await getInfoAsync(file.uri);
  if (!AVATAR_TYPES.includes(file.contentType) || !size || size > CHAT_PHOTO_MAX_BYTES) {
    throw new Error('Pick JPEG or PNG photos under 10 MB.');
  }
  const { data: target } = await client.post('/media/chat-photo-upload-url', {
    contentType: file.contentType,
    size,
  });
  const res = await uploadAsync(absoluteMediaUrl(target.uploadUrl), file.uri, {
    httpMethod: 'PUT',
    uploadType: FileSystemUploadType.BINARY_CONTENT,
    headers: target.headers,
  });
  if (res.status < 200 || res.status >= 300) throw new Error(`Upload failed (${res.status})`);
  return {
    key: target.key,
    width: file.width || asset.width || undefined,
    height: file.height || asset.height || undefined,
  };
}
