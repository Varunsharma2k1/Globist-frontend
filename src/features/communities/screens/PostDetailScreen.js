import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MoreHorizontal } from 'lucide-react-native';
import Header from '../../../components/Header';
import PostCard from '../components/PostCard';
import CommentRow from '../components/CommentRow';
import ReportDeleteSheet from '../components/ReportDeleteSheet';
import { useModActions } from '../useModActions';
import Avatar from '../../../components/Avatar';
import {
  useCommunities,
  useCommunityActions,
  useCommunityData,
} from '../../../hooks/useCommunities';
import { useAuth } from '../../../hooks/useAuth';
import { useOpenReply } from '../useOpenReply';
import { useTheme } from '../../../hooks/useTheme';
import { getCommunity } from '../../../data/communities';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';

/**
 * A single post: small line, title, full text, photos, trip details, then
 * replies and Share, and the reply thread. Replying happens on its own page
 * (PostReply): the "Post your reply" bar and the replies button open it.
 * "…" in the header: Delete (yours) or Report, plus moderator actions.
 */
export default function PostDetailScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { getPostById } = useCommunityData();
  const { user } = useAuth();
  const openReply = useOpenReply();
  const { loadPost, loadMoreComments } = useCommunities();
  const { deletePost, reportPost } = useCommunityActions();
  const [menuOpen, setMenuOpen] = useState(false);
  const postId = route.params?.postId;
  // The post and its comments load each time this page opens, and on
  // pull-to-refresh (no timer, see CommunityDetailScreen).
  useFocusEffect(
    useCallback(() => {
      loadPost(postId);
    }, [postId, loadPost])
  );
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await loadPost(postId);
    setRefreshing(false);
  };
  const styles = getStyles(colors);

  const post = getPostById(route.params?.postId);
  const community = post && getCommunity(post.communityId);
  // Pin / Remove / Ban, for moderators (hooks run before any early return).
  const { forPost } = useModActions(post?.communityId);
  if (!post || !community) return <View style={styles.container} />;

  // Deleted or reported from here: nothing left to show, so go back.
  const gone = () => navigation.goBack();
  const remove = async () => {
    if (await deletePost(post.id)) gone();
  };
  const report = async (reason) => {
    const done = await reportPost(post.id, reason);
    if (done) gone();
    return done;
  };

  return (
    <View style={styles.container}>
      <Header
        title={`c/${community.handle}`}
        onBack={() => navigation.goBack()}
        rightElement={
          <Pressable
            onPress={() => setMenuOpen(true)}
            style={styles.menuBtn}
            accessibilityRole="button"
            accessibilityLabel={post.isMine ? 'Post options' : 'Report post'}
          >
            <MoreHorizontal size={22} color={colors.ink} />
          </Pressable>
        }
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.textMuted}
            colors={[colors.ink]}
          />
        }
        // Comments come 30 at a time: near the bottom → the next 30.
        onScroll={({ nativeEvent: e }) => {
          const fromBottom =
            e.contentSize.height - (e.contentOffset.y + e.layoutMeasurement.height);
          if (fromBottom < 600) loadMoreComments(post.id);
        }}
        scrollEventThrottle={100}
      >
        <PostCard post={post} community={community} full onComment={() => openReply(post)} />

        <Text style={styles.commentsTitle}>
          Replies <Text style={styles.count}>{post.commentCount}</Text>
        </Text>
        {bestFirst(post).map((comment) => (
          <CommentRow
            key={comment.id}
            comment={comment}
            postId={post.id}
            communityId={post.communityId}
            isBest={comment.id === post.acceptedComment}
            // The asker picks the best answer on their question (not their own comment).
            canPickBest={post.isMine && post.type === 'question' && !comment.isMine}
          />
        ))}
        {/* More comments to load: they come as you scroll (spinner). */}
        {post.commentsCursor ? (
          <ActivityIndicator style={{ marginVertical: 16 }} color={colors.textMuted} />
        ) : null}
      </ScrollView>

      {/* Looks like a text box; opens the reply page (keyboard there). */}
      <View style={[styles.bar, { paddingBottom: SPACING.sm + insets.bottom }]}>
        <Avatar uri={user?.avatar} size={32} />
        <Pressable
          style={styles.fakeInput}
          onPress={() => openReply(post)}
          accessibilityRole="button"
          accessibilityLabel="Post your reply"
        >
          <Text style={styles.fakeInputText}>Post your reply</Text>
        </Pressable>
      </View>

      <ReportDeleteSheet
        visible={menuOpen}
        kind="post"
        isMine={post.isMine}
        modActions={forPost(post, { onRemoved: gone })}
        onClose={() => setMenuOpen(false)}
        onDelete={remove}
        onReport={report}
      />
    </View>
  );
}

/** A question's best answer goes to the top; the rest stay oldest first. */
function bestFirst(post) {
  const best = post.comments.find((c) => c.id === post.acceptedComment);
  return best ? [best, ...post.comments.filter((c) => c !== best)] : post.comments;
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: SPACING.md + 4,
      paddingBottom: SPACING.xl,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    commentsTitle: {
      ...FONTS.bold,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
      marginTop: SPACING.xl,
      marginBottom: SPACING.sm,
    },
    count: { color: colors.textMuted },
    menuBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    more: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      textAlign: 'center',
      paddingVertical: SPACING.md,
    },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      paddingHorizontal: SPACING.md,
      paddingTop: SPACING.sm,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
      backgroundColor: colors.background,
    },
    fakeInput: {
      flex: 1,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.pill,
      paddingHorizontal: SPACING.md,
      paddingVertical: 11,
      minHeight: 44,
      justifyContent: 'center',
    },
    fakeInputText: { ...FONTS.body, fontSize: 14, lineHeight: 19, color: colors.textMuted },
  });
}
