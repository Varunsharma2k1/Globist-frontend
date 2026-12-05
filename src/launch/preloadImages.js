import { Image as RNImage } from 'react-native';
import { Image } from 'expo-image';

/**
 * Downloads images into expo-image's memory + disk cache before they're
 * shown, so they paint on the first frame instead of fading in.
 *
 * Takes any mix of image sources:
 *   - remote URLs ("https://…" or { uri }) from the API / CDN
 *   - bundled assets (require('…jpg')). In a release build these are inside
 *     the app already; in development they're served by Metro over HTTP, so
 *     they're fetched like remote ones.
 * Each URL is fetched once per app session, however often it's asked for.
 * Resolves when everything asked for is done; never rejects.
 */
const jobs = new Map(); // url -> Promise

function urlOf(source) {
  if (typeof source === 'number') return RNImage.resolveAssetSource(source)?.uri;
  if (typeof source === 'string') return source;
  return source?.uri;
}

export function preloadImages(sources) {
  const urls = [...new Set((sources || []).map(urlOf))].filter(
    (u) => typeof u === 'string' && /^https?:/.test(u)
  );
  const fresh = urls.filter((u) => !jobs.has(u));
  if (fresh.length) {
    const job = Image.prefetch(fresh, 'memory-disk').catch(() => false);
    fresh.forEach((u) => jobs.set(u, job));
  }
  return Promise.all([...new Set(urls.map((u) => jobs.get(u)))]);
}

export default preloadImages;
