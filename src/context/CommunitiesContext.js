import { AppState } from 'react-native';
import React, { createContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadUserCaches, peekUserCache, writeUserCache } from '../utils/userCache';
import { STORAGE_KEYS } from '../config';
import { useAuth } from '../hooks/useAuth';
import * as api from '../api/communities';
import { appendPage, refreshFirstPage } from '../utils/pagedList';
import { STARTER_POST_IMAGES } from '../data/starterPostImages';
import { FEED_SORTS } from '../data/communities';
import { absoluteMediaUrl } from '../utils/mediaUrl';

/**
 * Communities, shared through the server (MongoDB): which communities you
 * joined, everyone's posts, comments and votes — so a post from one phone
 * shows on every other phone.
 *
 * The community catalogue (names, covers) and the starter posts still ship
 * in the app (src/data). Votes on those starter posts stay on this device;
 * everything people create goes to the server.
 *
 * Guests can browse; joining, posting, commenting and voting need an account.
 */
export const CommunitiesContext = createContext();

/**
 * A community's posts are kept in one list per feed order, because Trending
 * and New are different pages from the server: "kedarkantha-club:trending",
 * "kedarkantha-club:new".
 */
export const feedKey = (communityId, sort) => `${communityId}:${sort}`;

// Real posts have a Mongo id; the built-in sample posts don't (they can't take comments).
export const isServerId = (id) => /^[a-f0-9]{24}$/.test(String(id));
const hoursSince = (iso) => Math.max(0, (Date.now() - new Date(iso).getTime()) / 3600000);
const handleOf = (u) =>
  (u?.username || u?.name || 'traveller')
    .toLowerCase()
    .replace(/[^a-z0-9_.]+/g, '_')
    .replace(/^_|_$/g, '');

const toComment = (c) => ({
  id: String(c._id),
  createdAt: c.createdAt, // for the paging cursor (see commentCursor)
  handle: handleOf(c.user),
  hoursAgo: hoursSince(c.createdAt),
  text: c.text,
  likes: 0,
  isMine: Boolean(c.isMine),
  // 'visible', or 'hidden' (reported a lot: only its author sees it, "under review")
  status: c.status || 'visible',
  // ['been-there'] (completed a booked trip in this region) and/or ['operator'] (an agency)
  authorBadges: c.authorBadges || [],
  authorId: c.user?._id ? String(c.user._id) : null, // for a moderator's "Ban"
});

const toPost = (p) => ({
  id: String(p._id),
  // Starter posts: their photo ships with the app (data/starterPostImages).
  image: STARTER_POST_IMAGES[p.starterKey] || null,
  // Photos the author added (up to 4): full URLs on the CDN.
  photos: (p.photos || []).map(absoluteMediaUrl),
  communityId: p.community,
  handle: handleOf(p.user),
  author: p.user,
  hoursAgo: hoursSince(p.createdAt),
  createdAt: new Date(p.createdAt).getTime(),
  // Its place in Trending: posting time moved later by votes (server:
  // communities.trending.js). Older servers don't send it: same as createdAt.
  trendingAt: new Date(p.trendingAt || p.createdAt).getTime(),
  flair: p.flair,
  // 'question' | 'buddy' | 'conditions' | 'report' (data/communities POST_TYPES)
  type: p.type || 'question',
  place: p.place || '', // buddy, conditions
  // buddy ("Join my trip"): { trip, tripName, startDate, endDate, booked,
  // joined, bookedByMe } (older posts: no trip, maybe a budget), or null
  buddy: p.buddy || null,
  expiresAt: p.expiresAt || null, // buddy, conditions: leaves the feed after this
  acceptedComment: p.acceptedComment ? String(p.acceptedComment) : null, // question: best answer
  // report: { kind: 'booking' | 'tape', label, reel } — what proves the trip happened
  proof: p.proof || null,
  authorBadges: p.authorBadges || [], // see toComment
  authorId: p.user?._id ? String(p.user._id) : null, // for a moderator's "Ban"
  pinned: Boolean(p.pinned), // a moderator pinned it to the top
  title: p.title,
  body: p.body,
  score: p.score,
  serverVote: p.userVote || 0,
  commentCount: p.commentCount,
  comments: (p.comments || []).map(toComment),
  // Where the next page of comments starts (null = all loaded).
  commentsCursor: p.commentsNextCursor || null,
  isMine: Boolean(p.isMine),
  status: p.status || 'visible', // see toComment
  fromServer: true,
});

// The cursor that points at a comment: "<createdAt>_<id>" (server: shared/cursor.js).
const commentCursor = (c) => (c?.createdAt ? `${c.createdAt}_${c.id}` : undefined);

// "Not found" from the server: already hidden or deleted. For a report
// that's fine: it is out of sight either way.
const isNotFound = (e) => e?.response?.status === 404;

class NeedsSignIn extends Error {}

export const CommunitiesProvider = ({ children }) => {
  const { user } = useAuth();
  const signedIn = Boolean(user && !user.isGuest && user._id);

  const userId = signedIn ? String(user._id) : null;
  // Joined communities and their counts start from the copy saved on the
  // phone (utils/userCache), so the Inbox's Communities tab shows at once;
  // the server's lists replace them below.
  const [joined, setJoined] = useState(() => peekUserCache('communities:joined', userId) || []);
  const [stats, setStats] = useState(() => peekUserCache('communities:stats', userId) || {}); // slug -> { members, online }
  const [posts, setPosts] = useState({}); // feedKey(communityId, sort) -> [server post], in the server's order
  const [details, setDetails] = useState({}); // postId -> server post with comments
  // The latest `details`, readable from callbacks without re-creating them.
  const detailsRef = useRef(details);
  detailsRef.current = details;
  const [localVotes, setLocalVotes] = useState({}); // starter posts only
  // What you reported on this phone: hidden from YOU straight away (the
  // server only hides it from everyone after several reports).
  const [reported, setReported] = useState({ posts: [], comments: [] });
  const [pinned, setPinned] = useState({}); // communityId -> [pinned server posts]
  const [info, setInfo] = useState({}); // communityId -> { rules, joined, isModerator, banned }
  const localLoaded = useRef(false);

  // Starter-post votes and your reports (device only).
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.COMMUNITIES)
      .then((raw) => {
        const saved = raw ? JSON.parse(raw) : {};
        setLocalVotes(saved.votes || {});
        setReported({
          posts: saved.reported?.posts || [],
          comments: saved.reported?.comments || [],
        });
      })
      .catch(() => {})
      .finally(() => {
        localLoaded.current = true;
      });
  }, []);
  useEffect(() => {
    if (localLoaded.current) {
      AsyncStorage.setItem(
        STORAGE_KEYS.COMMUNITIES,
        JSON.stringify({ votes: localVotes, reported })
      ).catch(() => {});
    }
  }, [localVotes, reported]);

  // Save the joined list whenever it changes (server refresh, join, leave),
  // once the server's list is in, so an empty list never overwrites it.
  const joinedFromServer = useRef(false);
  useEffect(() => {
    if (userId && joinedFromServer.current) writeUserCache('communities:joined', userId, joined);
  }, [userId, joined]);

  const refreshMembership = useCallback(() => {
    if (!userId) joinedFromServer.current = false;
    // Just signed in / app just started: show the saved copy while the
    // server answers (unless the server is faster).
    let fresh = { stats: false, joined: false };
    if (userId) {
      loadUserCaches(userId).then(() => {
        const savedJoined = peekUserCache('communities:joined', userId);
        const savedStats = peekUserCache('communities:stats', userId);
        if (savedJoined && !fresh.joined) setJoined(savedJoined);
        if (savedStats && !fresh.stats) setStats(savedStats);
      });
    }
    api
      .getCommunityStats()
      .then((s) => {
        fresh.stats = true;
        setStats(s);
        writeUserCache('communities:stats', userId, s);
      })
      .catch(() => {});
    if (userId)
      api
        .getJoinedCommunities()
        .then((list) => {
          fresh.joined = true;
          joinedFromServer.current = true;
          setJoined(list);
        })
        .catch(() => {});
    else setJoined([]);
  }, [userId]);

  useEffect(() => {
    refreshMembership();
    setPosts({});
    setDetails({});
  }, [refreshMembership]);

  // Members / online counts: loaded when the app starts (refreshMembership)
  // and after you join or leave. No timer (it cost a request every 30 s for
  // every open app); instead, once each time the app comes back on screen.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active')
        api
          .getCommunityStats()
          .then(setStats)
          .catch(() => {});
    });
    return () => sub.remove();
  }, []);

  // ── Posts: one list per community and feed order (Trending, New), paged
  // with a cursor, 20 at a time. The server decides the order. ──
  // feedKey → { nextCursor, pagesLoaded, loading }
  const postPaging = useRef({});
  // feedKey → true while there are more posts to load (for the screen).
  const [postsHasMore, setPostsHasMore] = useState({});
  const pagingFor = (key) =>
    (postPaging.current[key] ??= { nextCursor: null, pagesLoaded: 0, loading: false });

  /**
   * Fetch the first page of a community's feed, in `sort` order ('trending'
   * or 'new'): on open, when switching order, and on pull-to-refresh.
   * If you've scrolled into later pages, they stay below (see refreshFirstPage).
   */
  const loadPosts = useCallback(async (communityId, sort) => {
    const key = feedKey(communityId, sort);
    try {
      const page = await api.getCommunityPostsPage(communityId, { sort });
      // The first page also lists the pinned posts, shown on top (useCommunityData).
      if (page.pinned) setPinned((m) => ({ ...m, [communityId]: page.pinned.map(toPost) }));
      const p = pagingFor(key);
      const loadedMore = p.pagesLoaded > 1;
      // When pages are merged, keep the server's order: by trending time or by posting time.
      let sortValue = (post) => post.createdAt;
      if (sort === 'trending') sortValue = (post) => post.trendingAt;
      setPosts((prev) => ({
        ...prev,
        [key]: refreshFirstPage(prev[key] || [], page.posts.map(toPost), { loadedMore, sortValue }),
      }));
      if (!loadedMore) {
        p.nextCursor = page.nextCursor;
        p.pagesLoaded = 1;
        setPostsHasMore((m) => ({ ...m, [key]: Boolean(page.nextCursor) }));
      }
    } catch {
      // Offline: keep what we have. Nothing yet? An empty list, so the
      // screen stops showing its loading spinner.
      setPosts((prev) => (prev[key] ? prev : { ...prev, [key]: [] }));
    }
  }, []);

  /** Load the next page of a feed (call near the end of the list). */
  const loadMorePosts = useCallback(async (communityId, sort) => {
    const key = feedKey(communityId, sort);
    const p = pagingFor(key);
    if (p.loading || !p.nextCursor) return;
    p.loading = true;
    try {
      const page = await api.getCommunityPostsPage(communityId, { sort, cursor: p.nextCursor });
      setPosts((prev) => ({
        ...prev,
        [key]: appendPage(prev[key] || [], page.posts.map(toPost)),
      }));
      p.nextCursor = page.nextCursor;
      p.pagesLoaded += 1;
      setPostsHasMore((m) => ({ ...m, [key]: Boolean(page.nextCursor) }));
    } catch {
      // offline: the next scroll tries again
    } finally {
      p.loading = false;
    }
  }, []);

  /** Reload both orders of a community's feed (after a moderator pins or restores a post). */
  const reloadFeeds = useCallback(
    (communityId) => Promise.all(FEED_SORTS.map((sort) => loadPosts(communityId, sort.id))),
    [loadPosts]
  );

  /**
   * Fetch one server post with the first page of its comments (on open and
   * every 15 s). Starter posts need nothing. Comments read oldest → newest:
   *  - first time: the post + its first 30 comments;
   *  - again later: the post's numbers are updated, the comments you have
   *    stay, and once you've reached the last comment, new ones are added
   *    at the end (fetched after the last one you have).
   */
  const loadPost = useCallback(async (postId) => {
    if (!isServerId(postId)) return;
    try {
      const fresh = toPost(await api.getCommunityPost(postId));
      // Read what we have NOW (a ref: a state updater may run later).
      const had = detailsRef.current[postId];
      // All comments loaded? Then new ones go after the last one we have.
      const atEnd = had && !had.commentsCursor ? had.comments[had.comments.length - 1] : null;
      setDetails((prev) => {
        const have = prev[postId];
        if (!have) return { ...prev, [postId]: fresh };
        // Keep our comments (and our place in them); take the new numbers.
        const { comments, commentsCursor, ...numbers } = fresh;
        return { ...prev, [postId]: { ...have, ...numbers } };
      });
      if (atEnd) {
        const page = await api.getCommunityComments(postId, { after: commentCursor(atEnd) });
        addCommentsPage(postId, page);
      }
    } catch {
      // keep what we have
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Add a page of comments to a post's detail (deduped), with its cursor. */
  const addCommentsPage = (postId, page) =>
    setDetails((prev) => {
      const have = prev[postId];
      if (!have) return prev;
      return {
        ...prev,
        [postId]: {
          ...have,
          comments: appendPage(have.comments, page.comments.map(toComment)),
          commentsCursor: page.nextCursor || null,
        },
      };
    });

  // postId → true while its next page of comments is loading.
  const commentsLoading = useRef({});
  /** Load the next page of a post's comments (call near the end of the list). */
  const loadMoreComments = useCallback(
    async (postId) => {
      const cursor = detailsRef.current[postId]?.commentsCursor;
      if (!cursor || commentsLoading.current[postId]) return;
      commentsLoading.current[postId] = true;
      try {
        addCommentsPage(postId, await api.getCommunityComments(postId, { after: cursor }));
      } catch {
        // offline: the next scroll tries again
      } finally {
        commentsLoading.current[postId] = false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const requireSignIn = useCallback(() => {
    if (!signedIn) throw new NeedsSignIn('Sign in to join communities and post');
  }, [signedIn]);

  const toggleJoin = useCallback(
    async (id) => {
      requireSignIn();
      const wasJoined = joined.includes(id);
      setJoined((prev) => (wasJoined ? prev.filter((j) => j !== id) : [...prev, id]));
      setStats((m) => {
        const cur = m[id] || { members: 0, online: 0 };
        const d = wasJoined ? -1 : 1; // you're online, so you count in both
        return {
          ...m,
          [id]: { members: Math.max(0, cur.members + d), online: Math.max(0, cur.online + d) },
        };
      });
      try {
        await (wasJoined ? api.leaveCommunity(id) : api.joinCommunity(id));
        api
          .getCommunityStats()
          .then(setStats)
          .catch(() => {});
      } catch (e) {
        refreshMembership(); // roll back to the server's truth
        throw e;
      }
    },
    [joined, requireSignIn, refreshMembership]
  );

  const patchPost = useCallback((postId, patch) => {
    setPosts((prev) => {
      const next = {};
      for (const [k, list] of Object.entries(prev)) {
        next[k] = list.map((p) => (p.id === postId ? { ...p, ...patch(p) } : p));
      }
      return next;
    });
    setDetails((prev) =>
      prev[postId] ? { ...prev, [postId]: { ...prev[postId], ...patch(prev[postId]) } } : prev
    );
  }, []);

  /** direction: 1 (up) or -1 (down); tapping the active one clears it. */
  const vote = useCallback(
    async (postId, direction) => {
      if (!isServerId(postId)) {
        setLocalVotes((prev) => ({
          ...prev,
          [postId]: prev[postId] === direction ? 0 : direction,
        }));
        return;
      }
      requireSignIn();
      const current =
        details[postId]?.serverVote ??
        Object.values(posts)
          .flat()
          .find((p) => p.id === postId)?.serverVote ??
        0;
      const value = current === direction ? 0 : direction;
      patchPost(postId, (p) => ({ serverVote: value, score: p.score + (value - p.serverVote) }));
      try {
        const res = await api.voteCommunityPost(postId, value);
        patchPost(postId, () => ({ serverVote: res.userVote, score: res.score }));
      } catch {
        loadPost(postId);
      }
    },
    [details, posts, patchPost, requireSignIn, loadPost]
  );

  const addPost = useCallback(
    // draft: { type, title, body, place?, buddy?, proof?, photos? } from PostComposerModal
    async (communityId, draft) => {
      requireSignIn();
      const post = toPost(await api.createCommunityPost(communityId, draft));
      // On top of New (the screen switches to it). Trending shows it once
      // it's reloaded: with no votes yet, it isn't always first there.
      const key = feedKey(communityId, 'new');
      setPosts((prev) => ({ ...prev, [key]: [post, ...(prev[key] || [])] }));
      return post;
    },
    [requireSignIn]
  );

  const addComment = useCallback(
    async (postId, text) => {
      requireSignIn();
      if (!isServerId(postId))
        throw new Error('This is a sample post. Comments are open on posts from members.');
      const c = toComment(await api.addCommunityComment(postId, text));
      patchPost(postId, (p) => ({
        commentCount: p.commentCount + 1,
        comments: [...p.comments, c],
      }));
      setDetails((prev) => {
        const d = prev[postId];
        // patchPost already added it when the detail exists; make sure it is there once.
        if (d && d.comments.some((x) => x.id === c.id)) return prev;
        return d ? { ...prev, [postId]: { ...d, comments: [...d.comments, c] } } : prev;
      });
      return c; // the saved comment (the reply screen closes once it has it)
    },
    [patchPost, requireSignIn]
  );

  // ── Community info and moderation ──

  /** Fetch { rules, joined, isModerator, banned } for a community (on open). */
  const loadInfo = useCallback(async (communityId) => {
    try {
      const data = await api.getCommunityInfo(communityId);
      setInfo((m) => ({ ...m, [communityId]: data }));
    } catch {
      // offline: keep what we have
    }
  }, []);

  /** Moderators: pin (true) or unpin (false) a post, then refresh the feed. */
  const pinPost = useCallback(
    async (communityId, postId, pinned) => {
      requireSignIn();
      await api.pinCommunityPost(postId, pinned);
      patchPost(postId, () => ({ pinned }));
      await reloadFeeds(communityId);
      return true;
    },
    [requireSignIn, patchPost, reloadFeeds]
  );

  /** Moderators: ban (true) or unban (false) someone in a community. */
  const banUser = useCallback(
    async (communityId, userId, banned) => {
      requireSignIn();
      await api.setCommunityBan(communityId, userId, banned);
      return true;
    },
    [requireSignIn]
  );

  // ── Buddy posts and questions ──

  /**
   * "Join my trip": message the author once you've booked the same trip and
   * date (the server refuses before that). Returns the chat to open.
   */
  const requestToJoin = useCallback(
    async (postId) => {
      requireSignIn();
      const { conversation } = await api.requestToJoinTrip(postId);
      return conversation;
    },
    [requireSignIn]
  );

  /** The asker picks the best answer on their question (commentId), or clears it (null). */
  const acceptAnswer = useCallback(
    async (postId, commentId) => {
      requireSignIn();
      const res = await api.acceptCommunityAnswer(postId, commentId);
      patchPost(postId, () => ({ acceptedComment: res.acceptedComment }));
      return true;
    },
    [requireSignIn, patchPost]
  );

  // ── Delete and report ──

  /** Take a post out of every list and the post page. */
  const dropPost = useCallback((postId) => {
    setPosts((prev) => {
      const next = {};
      for (const [k, list] of Object.entries(prev)) next[k] = list.filter((p) => p.id !== postId);
      return next;
    });
    setDetails((prev) => {
      if (!prev[postId]) return prev;
      const next = { ...prev };
      delete next[postId];
      return next;
    });
  }, []);

  /** Delete your own post. Returns true when done. */
  const deletePost = useCallback(
    async (postId) => {
      requireSignIn();
      await api.deleteCommunityPost(postId);
      dropPost(postId);
      return true;
    },
    [requireSignIn, dropPost]
  );

  /** Delete your own comment; the count drops if others could see it. */
  const deleteComment = useCallback(
    async (postId, commentId) => {
      requireSignIn();
      await api.deleteCommunityComment(commentId);
      patchPost(postId, (p) => {
        const gone = p.comments.find((c) => c.id === commentId);
        const counted = gone && gone.status === 'visible';
        return {
          comments: p.comments.filter((c) => c.id !== commentId),
          commentCount: counted ? Math.max(0, p.commentCount - 1) : p.commentCount,
        };
      });
      return true;
    },
    [requireSignIn, patchPost]
  );

  /** Report a post. It disappears for you at once. Returns true when done. */
  const reportPost = useCallback(
    async (postId, reason) => {
      requireSignIn();
      // Starter posts live only in the app: just hide them for you.
      if (isServerId(postId)) {
        try {
          await api.reportCommunityPost(postId, reason);
        } catch (e) {
          if (!isNotFound(e)) throw e;
        }
      }
      setReported((r) => ({ ...r, posts: [...new Set([...r.posts, postId])] }));
      return true;
    },
    [requireSignIn]
  );

  /** Report a comment. It disappears for you at once. Returns true when done. */
  const reportComment = useCallback(
    async (commentId, reason) => {
      requireSignIn();
      // Comments on starter posts live only in the app: just hide them for you.
      if (isServerId(commentId)) {
        try {
          await api.reportCommunityComment(commentId, reason);
        } catch (e) {
          if (!isNotFound(e)) throw e;
        }
      }
      setReported((r) => ({ ...r, comments: [...new Set([...r.comments, commentId])] }));
      return true;
    },
    [requireSignIn]
  );

  const value = useMemo(
    () => ({
      signedIn,
      joined,
      stats,
      posts,
      details,
      localVotes,
      reported,
      toggleJoin,
      vote,
      addPost,
      addComment,
      deletePost,
      deleteComment,
      reportPost,
      reportComment,
      requestToJoin,
      acceptAnswer,
      pinned,
      info,
      loadInfo,
      pinPost,
      banUser,
      loadPosts,
      loadMorePosts,
      reloadFeeds,
      postsHasMore,
      loadPost,
      loadMoreComments,
      refreshMembership,
    }),
    [
      signedIn,
      joined,
      stats,
      posts,
      details,
      localVotes,
      reported,
      toggleJoin,
      vote,
      addPost,
      addComment,
      deletePost,
      deleteComment,
      reportPost,
      reportComment,
      requestToJoin,
      acceptAnswer,
      pinned,
      info,
      loadInfo,
      pinPost,
      banUser,
      loadPosts,
      loadMorePosts,
      reloadFeeds,
      postsHasMore,
      loadPost,
      loadMoreComments,
      refreshMembership,
    ]
  );

  return <CommunitiesContext.Provider value={value}>{children}</CommunitiesContext.Provider>;
};

export { NeedsSignIn };
