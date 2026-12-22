import { useContext, useMemo } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useRequireAuth } from './useRequireAuth';
import { CommunitiesContext, feedKey } from '../context/CommunitiesContext';
import { getCommunity } from '../data/communities';

/** Raw communities state + actions (join, vote, post, comment, load). */
export const useCommunities = () => {
  const context = useContext(CommunitiesContext);
  if (!context) throw new Error('useCommunities must be used within a CommunitiesProvider');
  return context;
};

/**
 * Read helpers: posts from the server (starter posts included: they are
 * seeded there, see globist-backend communities.starter.js), live member
 * counts, and the viewer's votes.
 */
export const useCommunityData = () => {
  const { joined, stats, posts, details, reported, pinned, info } = useCommunities();

  return useMemo(() => {
    const isJoined = (id) => joined.includes(id);
    // Real numbers from the server only (no made-up base counts).
    const memberCount = (community) => stats[community.id]?.members || 0;
    const onlineCount = (community) => stats[community.id]?.online || 0;

    // Things you reported are out of your sight (posts, and comments inside a post).
    const reportedPosts = new Set(reported.posts);
    const reportedComments = new Set(reported.comments);
    const notReported = (post) => !reportedPosts.has(post.id);
    const keepComments = (post) => (post.comments || []).filter((c) => !reportedComments.has(c.id));

    const fromServer = (post) => ({
      ...post,
      userVote: post.serverVote,
      comments: keepComments(post),
    });

    return {
      joinedCommunities: joined.map(getCommunity).filter(Boolean),
      isJoined,
      memberCount,
      onlineCount,
      getPostById: (id) => {
        if (reportedPosts.has(id)) return null;
        if (details[id]) return fromServer(details[id]);
        const s = Object.values(posts)
          .flat()
          .find((p) => p.id === id);
        return s ? fromServer(s) : null;
      },
      /**
       * A community's feed in `sort` order ('trending' or 'new'), exactly as
       * the server ordered it (globist-backend communities.trending.js): no
       * re-sorting here, so a post doesn't jump while you vote on it.
       * Pinned posts first, whatever the order.
       */
      getPostsFor: (communityId, sort) => {
        const list = (posts[feedKey(communityId, sort)] || []).filter(notReported).map(fromServer);
        const pins = (pinned[communityId] || []).filter(notReported).map(fromServer);
        const pinIds = new Set(pins.map((p) => p.id));
        const rest = list.filter((p) => !pinIds.has(p.id) && !p.pinned);
        return [...pins, ...rest];
      },
      // False until the feed's first page has arrived: show a spinner, not "No posts yet".
      isFeedLoaded: (communityId, sort) => posts[feedKey(communityId, sort)] !== undefined,
      // { rules, joined, isModerator, banned } once loaded (loadInfo), else null
      communityInfo: (communityId) => info[communityId] || null,
      isModerator: (communityId) => Boolean(info[communityId]?.isModerator),
    };
  }, [joined, stats, posts, details, reported, pinned, info]);
};

/**
 * The actions, made safe for buttons: guests get the sign-in sheet, server
 * errors show a short alert, and nothing throws into the UI.
 */
export const useCommunityActions = () => {
  const navigation = useNavigation();
  const { requireAuth } = useRequireAuth(navigation);
  const ctx = useCommunities();

  return useMemo(() => {
    const guard =
      (fn) =>
      async (...args) => {
        if (!requireAuth(null)) return undefined;
        try {
          return await fn(...args);
        } catch (e) {
          const msg =
            e?.response?.data?.message ||
            (e && !e.isAxiosError && e.message) ||
            'Please try again.';
          Alert.alert('Something went wrong', msg);
          return undefined;
        }
      };
    return {
      toggleJoin: guard(ctx.toggleJoin),
      vote: guard(ctx.vote),
      addPost: guard(ctx.addPost),
      addComment: guard(ctx.addComment),
      deletePost: guard(ctx.deletePost),
      deleteComment: guard(ctx.deleteComment),
      reportPost: guard(ctx.reportPost),
      reportComment: guard(ctx.reportComment),
      requestToJoin: guard(ctx.requestToJoin),
      acceptAnswer: guard(ctx.acceptAnswer),
      pinPost: guard(ctx.pinPost),
      banUser: guard(ctx.banUser),
    };
  }, [
    ctx.toggleJoin,
    ctx.vote,
    ctx.addPost,
    ctx.addComment,
    ctx.deletePost,
    ctx.deleteComment,
    ctx.reportPost,
    ctx.reportComment,
    ctx.requestToJoin,
    ctx.acceptAnswer,
    ctx.pinPost,
    ctx.banUser,
    requireAuth,
  ]);
};
