import React, { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  Pressable,
  Alert,
  LayoutAnimation,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import PostCard from '../components/PostCard';
import CommunityHeader from '../components/CommunityHeader';
import PostComposerModal from '../components/PostComposerModal';
import {
  useCommunities,
  useCommunityActions,
  useCommunityData,
} from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { getCommunity, getPostType, COMMUNITIES } from '../../../data/communities';
import CommunityMiniCard from '../components/CommunityMiniCard';
import TypeFilter from '../components/TypeFilter';
import RulesCard from '../components/RulesCard';
import { useOpenReply } from '../useOpenReply';
import { confirmDialog } from '../../../components/ConfirmDialog';
import { getCanPost } from '../../../api/communities';
import { feedKey } from '../../../context/CommunitiesContext';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';

/** A community's page, Reddit-style: banner, join, Trending / New tabs and the post feed. */
export default function CommunityDetailScreen({ navigation, route }) {
  const community = getCommunity(route.params?.communityId);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { toggleJoin, addPost } = useCommunityActions();
  const { isJoined, memberCount, onlineCount, getPostsFor, isFeedLoaded, communityInfo } =
    useCommunityData();
  const { loadPosts, loadMorePosts, postsHasMore, loadInfo } = useCommunities();
  const communityId = community?.id;
  // 'trending' or 'new' (data/communities FEED_SORTS). The server orders the
  // posts, so each order is its own list, loaded when you pick it.
  const [sort, setSortState] = useState('trending');
  // Fresh posts each time this page opens, when you switch Trending / New,
  // and on pull-to-refresh. No timer: reloading every few seconds would cost
  // a request per open page all the time, for changes nobody is waiting on.
  useFocusEffect(
    useCallback(() => {
      if (!communityId) return;
      loadPosts(communityId, sort);
    }, [communityId, sort, loadPosts])
  );
  useFocusEffect(
    useCallback(() => {
      if (!communityId) return;
      loadInfo(communityId); // rules, and whether you moderate / are banned here
    }, [communityId, loadInfo])
  );
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await loadPosts(communityId, sort);
    setRefreshing(false);
  };
  const [typeFilter, setTypeFilter] = useState(null); // a post type id, or null = All
  const listRef = useRef(null);
  // Animate the reorder so switching Trending / New is visible.
  const setSort = (next) => {
    if (next === sort) return;
    // Same soft reflow as Explore's filters: posts glide, nothing flashes.
    LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
    setSortState(next);
  };
  const [composing, setComposing] = useState(false);
  const openReply = useOpenReply();
  const styles = getStyles(colors);

  if (!community) return <View style={styles.container} />;

  const joined = isJoined(community.id);
  const posts = getPostsFor(community.id, sort).filter((p) => !typeFilter || p.type === typeFilter);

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

  return (
    <View style={styles.container}>
      <FlatList
        // Render ~3 screens of rows, not the default 21: less work per
        // scroll frame, which is what keeps Android smooth.
        initialNumToRender={6}
        windowSize={7}
        ref={listRef}
        data={posts}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={
          <>
            <CommunityHeader
              community={community}
              joined={joined}
              members={memberCount(community)}
              online={onlineCount(community)}
              sort={sort}
              onSort={setSort}
              onBack={() => navigation.goBack()}
              onToggleJoin={() => toggleJoin(community.id)}
            />
            <RulesCard
              info={communityInfo(communityId)}
              onOpenQueue={() => navigation.navigate('ModQueue', { communityId })}
            />
            <TypeFilter value={typeFilter} onChange={setTypeFilter} />
          </>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={{ paddingBottom: 110 + insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={onRefresh}
        // Older posts, a page (20) at a time, as you near the end.
        onEndReached={() => loadMorePosts(communityId, sort)}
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
          // This order's first page is still on its way: a spinner, not "No posts yet".
          !isFeedLoaded(communityId, sort) ? (
            <ActivityIndicator style={{ marginVertical: 24 }} color={colors.textMuted} />
          ) : (
            <Text style={styles.empty}>
              {typeFilter
                ? `No ${getPostType(typeFilter).plural.toLowerCase()} yet.`
                : 'No posts yet. Be the first to share something.'}
            </Text>
          )
        }
        // Never a dead end: after the last post, other communities to explore.
        ListFooterComponent={
          // More posts on their way: a spinner, and "More communities"
          // only once you've reached the last post (nothing while the first
          // page loads: the list's own spinner shows then).
          !isFeedLoaded(communityId, sort) ? null : postsHasMore[feedKey(communityId, sort)] ? (
            <ActivityIndicator style={{ marginVertical: 24 }} color={colors.textMuted} />
          ) : (
            <View style={styles.more}>
              <Text style={styles.moreTitle}>More communities</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.moreRow}
              >
                {COMMUNITIES.filter((c) => c.id !== community.id).map((c) => (
                  <CommunityMiniCard
                    key={c.id}
                    community={c}
                    onPress={() => navigation.push('CommunityDetail', { communityId: c.id })}
                  />
                ))}
              </ScrollView>
            </View>
          )
        }
      />

      <Pressable
        style={[styles.fab, { bottom: SPACING.lg + insets.bottom }]}
        onPress={startPost}
        accessibilityRole="button"
        accessibilityLabel="Create post"
      >
        <Plus size={20} color={colors.inkContrast} strokeWidth={2.6} />
        <Text style={styles.fabText}>New post</Text>
      </Pressable>

      <PostComposerModal
        visible={composing}
        community={community}
        onClose={() => setComposing(false)}
        onSubmit={async (draft) => {
          const post = await addPost(community.id, draft);
          if (post) {
            // A brand-new post has no votes yet, so it may sit below others in
            // Trending; show New, where it's first, and make sure a type filter
            // isn't hiding it.
            setSort('new');
            setTypeFilter(null);
          }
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
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.divider,
      marginHorizontal: SPACING.lg,
    },
    more: { marginTop: SPACING.xl },
    moreTitle: {
      ...FONTS.heading,
      fontSize: 18,
      color: colors.ink,
      paddingHorizontal: SPACING.lg,
      marginBottom: SPACING.md,
    },
    moreRow: { paddingHorizontal: SPACING.lg },
    empty: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      textAlign: 'center',
      padding: SPACING.xl,
    },
    fab: {
      position: 'absolute',
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.ink,
      paddingHorizontal: SPACING.lg,
      paddingVertical: 14,
      borderRadius: RADIUS.pill,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.18,
      shadowRadius: 16,
      elevation: 4,
    },
    fabText: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.inkContrast },
  });
}
