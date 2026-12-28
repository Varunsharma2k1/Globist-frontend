import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { View, Text, FlatList, Alert, Share, StyleSheet, ActivityIndicator } from 'react-native';
import PostCard from '../components/PostCard';
import CommunityHeader from '../components/CommunityHeader';
import CommunityBottomBar from '../components/CommunityBottomBar';
import CommunityAboutSheet from '../components/CommunityAboutSheet';
import PostComposerModal from '../components/PostComposerModal';
import {
  useCommunities,
  useCommunityActions,
  useCommunityData,
} from '../../../hooks/useCommunities';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../hooks/useTheme';
import { getCommunity, getPostType } from '../../../data/communities';
import { useOpenReply } from '../useOpenReply';
import { confirmDialog } from '../../../components/ConfirmDialog';
import { SHEET_CLOSE_MS } from '../../../components/BottomSheet';
import { getCanPost } from '../../../api/communities';
import { feedKey } from '../../../context/CommunitiesContext';
import { SPACING, FONTS, LAYOUT } from '../../../theme';

// Newest first (pinned posts on top): the only order now that voting is gone.
const SORT = 'new';
const CARD_GAP = 14;

/**
 * A community's page: back and "…" (About), photo, name and tagline, the
 * post-type filters, then the feed as calm cards. A bar at the bottom offers
 * "Ask or share something" to members and "Join community" to everyone else.
 */
export default function CommunityDetailScreen({ navigation, route }) {
  const community = getCommunity(route.params?.communityId);
  const { colors } = useTheme();
  const { user } = useAuth();
  const { toggleJoin, addPost } = useCommunityActions();
  const { isJoined, memberCount, onlineCount, getPostsFor, isFeedLoaded, communityInfo } =
    useCommunityData();
  const { loadPosts, loadMorePosts, postsHasMore, loadInfo } = useCommunities();
  const communityId = community?.id;
  const [infoTried, setInfoTried] = useState(false);

  // Fresh posts each time this page opens and on pull-to-refresh (no timer:
  // reloading every few seconds would cost a request per open page).
  useFocusEffect(
    useCallback(() => {
      if (!communityId) return;
      loadPosts(communityId, SORT);
      // Rules, and whether you moderate / are banned / are a member here.
      loadInfo(communityId).finally(() => setInfoTried(true));
    }, [communityId, loadPosts, loadInfo])
  );
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await loadPosts(communityId, SORT);
    setRefreshing(false);
  };
  const [typeFilter, setTypeFilter] = useState(null); // a post type id, or null = All
  const [composing, setComposing] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [barHeight, setBarHeight] = useState(88);
  const openReply = useOpenReply();
  const styles = getStyles(colors);

  if (!community) return <View style={styles.container} />;

  const joined = isJoined(community.id);
  const info = communityInfo(communityId);
  const posts = getPostsFor(community.id, SORT).filter((p) => !typeFilter || p.type === typeFilter);
  // Wait for the membership answer so the wrong bar never flashes. Guests
  // see Join straight away (it opens sign-in).
  const known = !user || Boolean(info) || infoTried;
  let barMode = 'loading';
  if (known) barMode = info?.banned ? 'banned' : joined ? 'compose' : 'join';

  /**
   * Ask the server first (new accounts wait 3 days, or post a tape; newer
   * accounts get 3 posts a day), so nobody writes a whole post only to have
   * it refused. Offline? Open anyway: the server still checks on send.
   */
  const openComposer = async () => {
    try {
      const check = await getCanPost(community.id);
      if (!check.canPost) {
        Alert.alert("You can't post here yet", check.reason);
        return;
      }
    } catch (e) {
      if (e?.response?.status === 401) return; // not signed in: the sign-in screen is showing
    }
    setComposing(true);
  };

  const startPost = () => {
    if (joined) return openComposer();
    confirmDialog({
      title: `Join c/${community.handle}?`,
      message: 'Join this community to share your own posts.',
      confirmLabel: 'Join & post',
      cancelLabel: 'Not now',
    }).then(async (ok) => {
      if (!ok) return;
      await toggleJoin(community.id);
      openComposer();
    });
  };

  // From the About sheet: let it slide away first, then act.
  const afterSheet = (fn) => {
    setAboutOpen(false);
    setTimeout(fn, SHEET_CLOSE_MS);
  };
  const share = () =>
    afterSheet(() =>
      Share.share({ message: `Join c/${community.handle} on TripTape: ${community.tagline}` })
    );
  const leave = () =>
    afterSheet(() =>
      confirmDialog({
        title: `Leave ${community.name}?`,
        message: "You'll stop seeing it in your Inbox.",
        confirmLabel: 'Leave',
      }).then((ok) => ok && toggleJoin(community.id))
    );
  const openQueue = () => afterSheet(() => navigation.navigate('ModQueue', { communityId }));

  return (
    <View style={styles.container}>
      <FlatList
        // Render ~3 screens of rows, not the default 21: less work per
        // scroll frame, which is what keeps Android smooth.
        initialNumToRender={6}
        windowSize={7}
        data={posts}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={
          <CommunityHeader
            community={community}
            onBack={() => navigation.goBack()}
            onMore={() => setAboutOpen(true)}
            typeFilter={typeFilter}
            onTypeFilter={setTypeFilter}
          />
        }
        ItemSeparatorComponent={() => <View style={{ height: CARD_GAP }} />}
        // The bottom bar never covers the last post.
        contentContainerStyle={{ paddingBottom: barHeight + SPACING.lg }}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={onRefresh}
        // Older posts, a page (20) at a time, as you near the end.
        onEndReached={() => loadMorePosts(communityId, SORT)}
        onEndReachedThreshold={0.5}
        renderItem={({ item }) => (
          <View style={styles.postWrap}>
            <PostCard
              post={item}
              community={community}
              onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
              onComment={() => openReply(item)}
            />
          </View>
        )}
        ListEmptyComponent={
          // The first page is still on its way: a spinner, not "No posts yet".
          !isFeedLoaded(communityId, SORT) ? (
            <ActivityIndicator style={styles.spinner} color={colors.textMuted} />
          ) : (
            <Text style={styles.empty}>
              {typeFilter
                ? `No ${getPostType(typeFilter).plural.toLowerCase()} yet.`
                : 'No posts yet. Be the first to share something.'}
            </Text>
          )
        }
        // More posts on their way: a spinner at the end of the list.
        ListFooterComponent={
          isFeedLoaded(communityId, SORT) && postsHasMore[feedKey(communityId, SORT)] ? (
            <ActivityIndicator style={styles.spinner} color={colors.textMuted} />
          ) : null
        }
      />

      <CommunityBottomBar
        mode={barMode}
        onCompose={startPost}
        onJoin={() => toggleJoin(community.id)}
        onHeight={setBarHeight}
      />

      <CommunityAboutSheet
        visible={aboutOpen}
        onClose={() => setAboutOpen(false)}
        community={community}
        members={memberCount(community)}
        online={onlineCount(community)}
        info={info}
        joined={joined}
        onShare={share}
        onLeave={leave}
        onOpenQueue={openQueue}
      />

      <PostComposerModal
        visible={composing}
        community={community}
        onClose={() => setComposing(false)}
        onSubmit={async (draft) => {
          const post = await addPost(community.id, draft);
          // It's on top of the feed already; make sure a filter isn't hiding it.
          if (post) setTypeFilter(null);
          return post; // the composer closes only once the post is saved
        }}
      />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    postWrap: {
      paddingHorizontal: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    spinner: { marginVertical: SPACING.lg },
    empty: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      textAlign: 'center',
      padding: SPACING.xl,
    },
  });
}
