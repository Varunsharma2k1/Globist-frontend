import client from './client';
import { absoluteMediaUrl } from '../utils/mediaUrl';
import { withMedia } from './reels';

/**
 * Home API: one payload for the Home screen (GET /home), the paged
 * "Happening now" list (GET /happening), one happening item's page
 * (GET /happening/:slug) and one tape by id (GET /reels/:id).
 */
const shapeTape = (t) =>
  t
    ? {
        ...t,
        mediaUrl: absoluteMediaUrl(t.mediaUrl),
        hlsUrl: absoluteMediaUrl(t.hlsUrl),
        thumbnailUrl: absoluteMediaUrl(t.thumbnailUrl),
      }
    : null;

export async function getHome() {
  const { data } = await client.get('/home');
  return {
    mapStats: data.mapStats || null,
    happening: data.happening || [],
    tapeOfDay: shapeTape(data.tapeOfDay),
    activePlan: data.activePlan
      ? {
          ...data.activePlan,
          members: (data.activePlan.members || []).map((m) => ({
            ...m,
            avatar: absoluteMediaUrl(m.avatar),
          })),
        }
      : null,
  };
}

/** @param {string|null} cursor @param {'event'|'weather'|'road'|null} kind */
export async function getHappening(cursor, kind) {
  const params = { limit: 20 };
  if (cursor) params.cursor = cursor;
  if (kind) params.kind = kind;
  const { data } = await client.get('/happening', { params });
  return data; // { items, nextCursor, total }
}

/**
 * One happening (or "Don't miss") item's page: { item, region, place }.
 * `place` ({ key, name }) is null when the item is about the whole state.
 */
export async function getHappeningItem(slug) {
  const { data } = await client.get(`/happening/${encodeURIComponent(slug)}`);
  return data;
}

export const getReelById = async (id) =>
  withMedia((await client.get(`/reels/${encodeURIComponent(id)}`)).data);
