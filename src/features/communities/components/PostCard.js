import React, { useState } from 'react';
import { View, Text, Image, Pressable, Share, StyleSheet } from 'react-native';
import { MessageCircle, Share2, MoreHorizontal } from 'lucide-react-native';
import VotePill from './VotePill';
import ReportDeleteSheet from './ReportDeleteSheet';
import PostTypeDetails from './PostTypeDetails';
import AuthorBadges from './AuthorBadges';
import PostPhotos from './PostPhotos';
import { useModActions } from '../useModActions';
import { getPostType } from '../../../data/communities';
import { useCommunityActions } from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { compact, timeAgo } from '../utils/format';
import Avatar from '../../../components/Avatar';

const AVATAR_SIZE = 32;

/**
 * One community post: author, type chip, title, text, photos, what its type
 * adds (a buddy trip, a place… see PostTypeDetails), and the vote /
 * comment / share bar. `full` shows the whole text (post page); otherwise it
 * is trimmed and the card opens the post when pressed.
 *
 * The "…" button opens Delete (your post) or Report (someone else's).
 * `onRemoved` runs after either succeeds, e.g. to leave the post's page.
 */
export default function PostCard({ post, community, full, onPress, onComment, onRemoved }) {
  const { colors } = useTheme();
  const { vote, deletePost, reportPost } = useCommunityActions();
  const { forPost } = useModActions(post.communityId); // Pin / Remove / Ban, for moderators
  const [menuOpen, setMenuOpen] = useState(false);
  const styles = getStyles(colors);
  const kind = getPostType(post.type); // Question / Join my trip / Trip report
  // A trip report's main content is how the trip went (the text). Its title
  // is usually just the trip's name, already shown as "Verified trip: …",
  // so it is only shown when the writer gave it one of their own.
  const isReport = post.type === 'report';
  const showTitle = !isReport || post.title !== post.proof?.label;
  const underReview = post.status === 'hidden'; // only its author ever gets it like this

  const remove = async () => {
    if (await deletePost(post.id)) onRemoved?.();
  };
  const report = async (reason) => {
    const done = await reportPost(post.id, reason);
    if (done) onRemoved?.();
    return done;
  };

  const share = () =>
    Share.share({
      message: `${post.title}\n\nc/${community.handle} on TripTape, by u/${post.handle}`,
    });

  return (
    <Pressable onPress={onPress} disabled={full} style={styles.card}>
      <View style={styles.metaRow}>
        <Avatar uri={post.avatar} size={AVATAR_SIZE} />
        <Text style={styles.meta} numberOfLines={1}>
          <Text style={styles.metaStrong}>u/{post.handle}</Text> · {timeAgo(post.hoursAgo)}
        </Text>
        <AuthorBadges badges={post.authorBadges} />
        <View style={styles.spacer} />
        <View style={styles.flair}>
          <Text style={styles.flairText}>{kind.label}</Text>
        </View>
        <Pressable
          onPress={() => setMenuOpen(true)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={post.isMine ? 'Post options' : 'Report post'}
        >
          <MoreHorizontal size={20} color={colors.textMuted} />
        </Pressable>
      </View>

      {underReview ? (
        <View style={[styles.review, { backgroundColor: colors.tint.amber.bg }]}>
          <Text style={[styles.reviewText, { color: colors.tint.amber.fg }]}>
            Under review · hidden from others after reports
          </Text>
        </View>
      ) : null}

      {showTitle ? <Text style={styles.title}>{post.title}</Text> : null}
      {isReport ? (
        <>
          {/* Which trip first, then how it went as the main text. */}
          <PostTypeDetails post={post} first={!showTitle} />
          {post.body ? (
            <Text style={styles.reportBody} numberOfLines={full ? undefined : 6}>
              {post.body}
            </Text>
          ) : null}
          {post.image ? (
            <Image source={post.image} style={styles.image} resizeMode="cover" />
          ) : null}
          <PostPhotos photos={post.photos} />
        </>
      ) : (
        <>
          {post.body ? (
            <Text style={styles.body} numberOfLines={full ? undefined : 3}>
              {post.body}
            </Text>
          ) : null}
          {post.image ? (
            <Image source={post.image} style={styles.image} resizeMode="cover" />
          ) : null}
          <PostPhotos photos={post.photos} />
          <PostTypeDetails post={post} />
        </>
      )}

      <View style={styles.actions}>
        <VotePill score={post.score} vote={post.userVote} onVote={(d) => vote(post.id, d)} />
        <Pressable
          style={styles.action}
          onPress={onComment || onPress}
          hitSlop={6}
          accessibilityLabel="Comments"
        >
          <MessageCircle size={18} color={colors.textMuted} />
          <Text style={styles.actionText}>{compact(post.commentCount)}</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={share} hitSlop={6} accessibilityLabel="Share">
          <Share2 size={17} color={colors.textMuted} />
          <Text style={styles.actionText}>Share</Text>
        </Pressable>
      </View>

      <ReportDeleteSheet
        visible={menuOpen}
        kind="post"
        isMine={post.isMine}
        modActions={forPost(post, { onRemoved })}
        onClose={() => setMenuOpen(false)}
        onDelete={remove}
        onReport={report}
      />
    </Pressable>
  );
}

// Flat, airy list item (no card/shadow): content separated by space and a
// hairline divider, like Threads / Apple News.
function getStyles(colors) {
  return StyleSheet.create({
    card: {
      paddingVertical: SPACING.lg,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginBottom: SPACING.sm + 4,
    },
    // Shrinks (with "…") before the badges and type chip do.
    meta: { flexShrink: 1, ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted },
    spacer: { flex: 1 },
    metaStrong: { ...FONTS.semibold, color: colors.text },
    // The post's type: an outline only, black or white with the theme.
    flair: {
      paddingHorizontal: SPACING.sm,
      paddingVertical: 1,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.ink,
    },
    flairText: { ...FONTS.semibold, fontSize: 12, lineHeight: 16, color: colors.ink },
    review: {
      alignSelf: 'flex-start',
      paddingHorizontal: SPACING.sm,
      paddingVertical: 4,
      borderRadius: RADIUS.sm,
      marginBottom: SPACING.sm,
    },
    reviewText: { ...FONTS.semibold, fontSize: 12, lineHeight: 16 },
    title: { ...FONTS.bold, fontSize: 18, lineHeight: 24, color: colors.ink },
    body: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      marginTop: SPACING.sm,
    },
    // A trip report's text is the post itself: full colour and a bit larger.
    reportBody: {
      ...FONTS.body,
      fontSize: 16,
      lineHeight: 23,
      color: colors.ink,
      marginTop: SPACING.sm,
    },
    image: {
      width: '100%',
      height: 190,
      borderRadius: RADIUS.md,
      marginTop: SPACING.md,
      backgroundColor: colors.surfaceMuted,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.lg,
      marginTop: SPACING.md,
    },
    action: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
    actionText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.textMuted },
  });
}
