import client from './client';
import { absoluteMediaUrl } from '../utils/mediaUrl';
import { withMedia } from './reels';

/**
 * Home API: one payload for the Home screen (GET /home), the paged
 * "Happening now" list (GET /happening) and one tape by id (GET /reels/:id).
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

export async function getHappening(cursor) {
  const { data } = await client.get('/happening', {
    params: { limit: 20, ...(cursor ? { cursor } : {}) },
  });
  return data; // { items, nextCursor, total }
}

export const getReelById = async (id) =>
  withMedia((await client.get(`/reels/${encodeURIComponent(id)}`)).data);
