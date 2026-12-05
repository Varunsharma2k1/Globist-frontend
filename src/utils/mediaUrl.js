import { CONFIG } from '../config';

/**
 * Turns a server-relative path ("/uploads/…", "/api/media/local-upload/…")
 * into a full URL on the server the app is using (CONFIG.API_BASE_URL, from
 * EXPO_PUBLIC_API_URL or, in development, your computer's address).
 *
 * The server never puts a machine's address in what it returns or stores:
 * in local development it sends paths, and the app adds the address here.
 * That's why the same code and database work on every machine and network.
 * Full URLs (R2/CDN, https://…) pass through unchanged.
 */
export function absoluteMediaUrl(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('/')) return url || null;
  const origin = CONFIG.API_BASE_URL.replace(/\/api\/?$/, '');
  return `${origin}${url}`;
}

export default absoluteMediaUrl;
