import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { getLikedReelIds, likeReel, unlikeReel } from '../../../api/reels';
import { useAuth } from '../../../hooks/useAuth';
import { createLikeSync } from '../likeSync';

const ReelEngagementContext = createContext(null);
const isServerId = (id) => /^[a-f0-9]{24}$/.test(String(id || ''));

/**
 * App-wide likes for tapes, backed by the server:
 *  - which tapes I liked (GET /reels/liked-ids, plus `likedByMe` on feed
 *    pages via rememberLiked), so hearts are filled everywhere;
 *  - like / unlike show instantly; likeSync gets the server to agree in the
 *    background (merges fast taps, retries through network blips, only
 *    undoes a like if the server really refuses it), then the server's
 *    count replaces the estimate;
 *  - share counts are kept for this session only.
 */
export function ReelEngagementProvider({ children }) {
  const { user } = useAuth();
  const meId = user && !user.isGuest ? String(user._id) : null;
  const [likedIds, setLikedIds] = useState(() => new Set());
  const [likeCounts, setLikeCounts] = useState({}); // reelId -> latest count from server
  const [commentDelta, setCommentDelta] = useState({}); // reelId -> comments added/removed here
  const [sharesById, setSharesById] = useState({});

  /** Show a tape as liked / not liked (no server call). */
  const showLiked = useCallback((id, on) => {
    setLikedIds((prev) => {
      if (prev.has(id) === on) return prev;
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  // One sender for the whole app (see likeSync.js). Created once: the
  // setters it uses never change.
  const syncRef = useRef(null);
  if (!syncRef.current) {
    syncRef.current = createLikeSync({
      send: (id, on) => (on ? likeReel(id) : unlikeReel(id)),
      onSaved: (id, likes) => setLikeCounts((prev) => ({ ...prev, [id]: likes })),
      onRevert: (id, liked, count) => {
        showLiked(id, liked);
        setLikeCounts((prev) => ({ ...prev, [id]: count }));
      },
    });
  }
  const sync = syncRef.current;

  // Back in the app: send any likes still waiting (e.g. after no signal).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && sync.retryAll());
    return () => sub.remove();
  }, [sync]);

  useEffect(() => {
    sync.clear(); // a different person (or none): drop the last one's waiting likes
    setLikedIds(new Set());
    setLikeCounts({});
    if (!meId) return undefined;
    let alive = true;
    getLikedReelIds()
      // Merge, don't replace: a feed page may have arrived first (rememberLiked).
      .then((ids) => alive && setLikedIds((prev) => new Set([...prev, ...ids])))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [meId, sync]);

  const isLiked = useCallback((reelId) => likedIds.has(String(reelId)), [likedIds]);

  const likesFor = useCallback(
    (reel) => likeCounts[String(reel._id)] ?? reel.likes ?? 0,
    [likeCounts]
  );

  /** Sets liked on/off. Returns false if it can't (guest / unsaved tape). */
  const setLiked = useCallback(
    (reel, on) => {
      const id = String(reel._id);
      if (!meId || !isServerId(id)) return false;
      if (likedIds.has(id) === on) return true;
      const before = likesFor(reel);
      // 1. Show it now (the count is an estimate until the server answers).
      showLiked(id, on);
      setLikeCounts((prev) => ({ ...prev, [id]: Math.max(0, before + (on ? 1 : -1)) }));
      // 2. Get the server to agree, in the background.
      sync.set(id, on, { liked: !on, count: before });
      return true;
    },
    [meId, likedIds, likesFor, showLiked, sync]
  );

  /**
   * Feed pages say for each reel whether I liked it (`likedByMe`). Folding
   * that in keeps hearts right even for likes older than the /liked-ids list.
   * Reels without the flag (guests, other screens) are left as they are.
   */
  const rememberLiked = useCallback((reels) => {
    // Skip tapes whose like/unlike is still on its way: the screen shows the
    // user's newest choice, which this (older) page doesn't know about yet.
    const liked = reels
      .filter((r) => r.likedByMe === true && !syncRef.current.isPending(String(r._id)))
      .map((r) => String(r._id));
    if (!liked.length) return;
    setLikedIds((prev) => {
      if (liked.every((id) => prev.has(id))) return prev; // nothing new, skip a re-render
      const next = new Set(prev);
      liked.forEach((id) => next.add(id));
      return next;
    });
  }, []);

  const bumpComments = useCallback((reelId, by) => {
    setCommentDelta((prev) => ({ ...prev, [reelId]: (prev[reelId] || 0) + by }));
  }, []);

  // `by`: how many shares to add (an in-app send can go to several chats at once).
  const recordShare = useCallback((reelId, by = 1) => {
    setSharesById((prev) => ({ ...prev, [reelId]: (prev[reelId] || 0) + by }));
  }, []);

  const value = useMemo(
    () => ({
      meId,
      isLiked,
      likesFor,
      setLiked,
      rememberLiked,
      commentDelta,
      bumpComments,
      sharesById,
      recordShare,
    }),
    [
      meId,
      isLiked,
      likesFor,
      setLiked,
      rememberLiked,
      commentDelta,
      bumpComments,
      sharesById,
      recordShare,
    ]
  );

  return <ReelEngagementContext.Provider value={value}>{children}</ReelEngagementContext.Provider>;
}

/** The shared store, or null outside the provider. */
export function useReelEngagement() {
  return useContext(ReelEngagementContext);
}
