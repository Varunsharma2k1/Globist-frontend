import { AppState } from 'react-native';
import React, { createContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadUserCaches, peekUserCache, writeUserCache } from '../utils/userCache';
import { STORAGE_KEYS } from '../config';
import { useAuth } from '../hooks/useAuth';
import * as api from '../api/communities';
import { appendPage, refreshFirstPage } from '../utils/pagedList';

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

const isServerId = (id) => /^[a-f0-9]{24}$/.test(String(id));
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
});

const toPost = (p) => ({
  id: String(p._id),
  communityId: p.community,
  handle: handleOf(p.user),
  author: p.user,
  hoursAgo: hoursSince(p.createdAt),
  createdAt: new Date(p.createdAt).getTime(),
  flair: p.flair,
  title: p.title,
  body: p.body,
  score: p.score,
  serverVote: p.userVote || 0,
  commentCount: p.commentCount,
  comments: (p.comments || []).map(toComment),
  // Where the next page of comments starts (null = all loaded).
  commentsCursor: p.commentsNextCursor || null,
  isMine: Boolean(p.isMine),
  fromServer: true,
});

// The cursor that points at a comment: "<createdAt>_<id>" (server: shared/cursor.js).
const commentCursor = (c) => (c?.createdAt ? `${c.createdAt}_${c.id}` : undefined);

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
  const [posts, setPosts] = useState({}); // communityId -> [server post]
  const [details, setDetails] = useState({}); // postId -> server post with comments
  // The latest `details`, readable from callbacks without re-creating them.
  const detailsRef = useRef(details);
  detailsRef.current = details;
  const [localVotes, setLocalVotes] = useState({}); // starter posts only
  const localLoaded = useRef(false);

  // Starter-post votes (device only).
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.COMMUNITIES)
      .then((raw) => {
        const saved = raw ? JSON.parse(raw) : {};
        setLocalVotes(saved.votes || {});
      })
      .catch(() => {})
      .finally(() => {
        localLoaded.current = true;
      });
  }, []);
  useEffect(() => {
    if (localLoaded.current) {
      AsyncStorage.setItem(STORAGE_KEYS.COMMUNITIES, JSON.stringify({ votes: localVotes })).catch(
        () => {}
      );
    }
  }, [localVotes]);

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

  // Keep members / online fresh while the app is open.
  useEffect(() => {
    const t = setInterval(() => {
      if (AppState.currentState === 'active')
        api
          .getCommunityStats()
          .then(setStats)
          .catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, []);

  // ── Posts, paged with a cursor (20 at a time, newest first) ──
  // communityId → { nextCursor, pagesLoaded, loading }
  const postPaging = useRef({});
  // communityId → true while there are older posts to load (for the screen).
  const [postsHasMore, setPostsHasMore] = useState({});
  const pagingFor = (communityId) =>
    (postPaging.current[communityId] ??= { nextCursor: null, pagesLoaded: 0, loading: false });

  /**
   * Fetch a community's newest posts (on open, every 15 s, pull-to-refresh).
   * If you've scrolled into older pages, they stay below (see refreshFirstPage).
   */
  const loadPosts = useCallback(async (communityId) => {
    try {
      const page = await api.getCommunityPostsPage(communityId);
      const p = pagingFor(communityId);
      const loadedMore = p.pagesLoaded > 1;
      setPosts((prev) => ({
        ...prev,
        [communityId]: refreshFirstPage(prev[communityId] || [], page.posts.map(toPost), {
          loadedMore,
          sortValue: (post) => post.createdAt,
        }),
      }));
      if (!loadedMore) {
        p.nextCursor = page.nextCursor;
        p.pagesLoaded = 1;
        setPostsHasMore((m) => ({ ...m, [communityId]: Boolean(page.nextCursor) }));
      }
    } catch {
      // offline: keep what we have
    }
  }, []);

  /** Load the next page of older posts (call near the end of the list). */
  const loadMorePosts = useCallback(async (communityId) => {
    const p = pagingFor(communityId);
    if (p.loading || !p.nextCursor) return;
    p.loading = true;
    try {
      const page = await api.getCommunityPostsPage(communityId, { cursor: p.nextCursor });
      setPosts((prev) => ({
        ...prev,
        [communityId]: appendPage(prev[communityId] || [], page.posts.map(toPost)),
      }));
      p.nextCursor = page.nextCursor;
      p.pagesLoaded += 1;
      setPostsHasMore((m) => ({ ...m, [communityId]: Boolean(page.nextCursor) }));
    } catch {
      // offline: the next scroll tries again
    } finally {
      p.loading = false;
    }
  }, []);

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
    async (communityId, { title, body, flair }) => {
      requireSignIn();
      const post = toPost(await api.createCommunityPost(communityId, { title, body, flair }));
      setPosts((prev) => ({ ...prev, [communityId]: [post, ...(prev[communityId] || [])] }));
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
    },
    [patchPost, requireSignIn]
  );

  const value = useMemo(
    () => ({
      signedIn,
      joined,
      stats,
      posts,
      details,
      localVotes,
      toggleJoin,
      vote,
      addPost,
      addComment,
      loadPosts,
      loadMorePosts,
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
      toggleJoin,
      vote,
      addPost,
      addComment,
      loadPosts,
      loadMorePosts,
      postsHasMore,
      loadPost,
      loadMoreComments,
      refreshMembership,
    ]
  );

  return <CommunitiesContext.Provider value={value}>{children}</CommunitiesContext.Provider>;
};

export { NeedsSignIn };
