import { uploadAsync, FileSystemUploadType, getInfoAsync } from 'expo-file-system/legacy';
import { requireOptionalNativeModule } from 'expo';
import client from './client';
import { absoluteMediaUrl } from '../utils/mediaUrl';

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

async function putFile(fileUri, { uploadUrl, headers }, onProgress) {
  const res = await uploadAsync(absoluteMediaUrl(uploadUrl), fileUri, {
    httpMethod: 'PUT',
    uploadType: FileSystemUploadType.BINARY_CONTENT,
    headers,
    sessionType: 1, // background session on iOS; ignored on Android
  });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Upload failed (${res.status})`);
  }
  onProgress?.(1);
}

async function registerReel(key, details) {
  const { data } = await client.post('/media/reels', { key, ...details });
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
 */
export async function publishReel(file, details, onStage) {
  const contentType = reelContentType(file.mimeType);
  onStage?.('uploading');
  const target = await getUploadUrl(contentType);
  await putFile(file.uri, target);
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
  return { uri: small.uri, contentType: 'image/jpeg' };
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

const TRIP_PHOTO_WIDTH = 1600; // sharp on any phone, ~200–400 KB as JPEG
const TRIP_PHOTO_MAX_BYTES = 8 * 1024 * 1024;

/**
 * A photo for one of the agency's trips: resized, uploaded straight to R2
 * with a size-locked presigned URL. Returns the URL to save on the trip.
 * @param {{ uri: string, mimeType?: string }} asset - picked image
 */
export async function uploadTripPhoto(asset) {
  const file = await shrinkImage(asset, TRIP_PHOTO_WIDTH);
  const { size } = await getInfoAsync(file.uri);
  if (!AVATAR_TYPES.includes(file.contentType) || size > TRIP_PHOTO_MAX_BYTES) {
    throw new Error('Pick JPEG or PNG photos under 8 MB.');
  }
  const { data: target } = await client.post('/media/trip-photo-upload-url', {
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
