import React from 'react';
import { View, Text, Image, Pressable, Share, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Share2 } from 'lucide-react-native';
import PostTypeDetails from './PostTypeDetails';
import PostPhotos from './PostPhotos';
import { PostMetaLine, PostFacts, PostFooter, ViewTripLink } from './PostCardParts';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { tripDates } from '../utils/format';
import { canViewTrip, openBuddyTrip } from '../utils/buddy';

/**
 * One community post.
 *   feed (default): a calm card — small line, title, two lines of text,
 *     photos, then replies. A Join-my-trip post shows its trip and dates
 *     instead of text, and "View trip" (same as "Book this date to join").
 *     Tapping the card opens the post.
 *   full (post page): no card, the whole text, the trip box with booking and
 *     messaging (PostTypeDetails), then replies and Share. Report / Delete /
 *     moderator actions are on the post page's "…" button.
 */
export default function PostCard({ post, community, full, onPress, onComment }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  // A trip report's title is usually just the trip's name, already shown as
  // "Verified trip: …": only shown when the writer gave it one of their own.
  const showTitle = post.type !== 'report' || post.title !== post.proof?.label;
  const underReview = post.status === 'hidden'; // only its author ever gets it like this
  const buddy = post.type === 'buddy' && post.buddy ? post.buddy : null;
  const text = { color: colors.text };

  const share = () =>
    Share.share({
      message: `${post.title}\n\nc/${community.handle} on TripTape, by ${post.handle}`,
    });

  let right = null;
  if (full) {
    right = (
      <Pressable
        onPress={share}
        style={({ pressed }) => [styles.share, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Share post"
      >
        <Share2 size={16} color={colors.textMuted} />
        <Text style={[styles.shareText, { color: colors.textMuted }]}>Share</Text>
      </Pressable>
    );
  } else if (buddy && canViewTrip(post) && !full) {
    right = <ViewTripLink onPress={() => openBuddyTrip(navigation, post)} />;
  }

  const viewTrip = !full && buddy && canViewTrip(post);
  const a11yActions = [
    { name: 'activate', label: 'Open post' },
    { name: 'replies', label: 'Open replies' },
    ...(viewTrip ? [{ name: 'viewTrip', label: 'View trip' }] : []),
  ];
  const onA11yAction = ({ nativeEvent }) => {
    if (nativeEvent.actionName === 'activate') onPress?.();
    if (nativeEvent.actionName === 'replies') (onComment || onPress)?.();
    if (nativeEvent.actionName === 'viewTrip') openBuddyTrip(navigation, post);
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={full}
      style={({ pressed }) => [
        full ? styles.plain : [styles.card, { backgroundColor: colors.surfaceMuted }],
        pressed && !full && styles.pressed,
      ]}
      accessibilityRole={full ? undefined : 'button'}
      accessibilityLabel={full ? undefined : `${post.title}. Open post`}
      // The card is one button for screen readers, so its inner buttons
      // (replies, View trip) are offered as actions on it.
      accessibilityActions={full ? undefined : a11yActions}
      onAccessibilityAction={full ? undefined : onA11yAction}
    >
      <PostMetaLine post={post} />

      {underReview ? (
        <View style={[styles.review, { backgroundColor: colors.tint.amber.bg }]}>
          <Text style={[styles.reviewText, { color: colors.tint.amber.fg }]}>
            Under review · hidden from others after reports
          </Text>
        </View>
      ) : null}

      {showTitle ? <Text style={[styles.title, { color: colors.ink }]}>{post.title}</Text> : null}

      {buddy && !full ? (
        // The trip, not the text: that's what readers decide on.
        <View style={styles.gapTop}>
          {buddy.tripName || post.place ? (
            <Text style={[styles.body, text]} numberOfLines={2}>
              {buddy.tripName || post.place}
            </Text>
          ) : null}
          {buddy.startDate ? (
            <Text style={[styles.dates, { color: colors.textMuted }]}>
              {tripDates(buddy.startDate, buddy.endDate || buddy.startDate)}
            </Text>
          ) : null}
        </View>
      ) : post.body ? (
        <Text style={[styles.body, styles.gapTop, text]} numberOfLines={full ? undefined : 2}>
          {post.body}
        </Text>
      ) : null}

      {post.image ? (
        <Image
          source={post.image}
          style={[styles.image, { backgroundColor: colors.background }]}
          resizeMode="cover"
        />
      ) : null}
      <PostPhotos photos={post.photos} />
      <PostFacts post={post} />
      {full && buddy ? <PostTypeDetails post={post} /> : null}

      <PostFooter post={post} onReplies={onComment || onPress} right={right} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, padding: 20 },
  plain: { paddingVertical: SPACING.sm },
  pressed: { opacity: 0.85 },
  review: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    marginTop: SPACING.sm,
  },
  reviewText: { ...FONTS.semibold, fontSize: 12, lineHeight: 16 },
  title: { ...FONTS.bold, fontSize: 18, lineHeight: 24, marginTop: SPACING.sm },
  body: { ...FONTS.body, fontSize: 16, lineHeight: 23 },
  gapTop: { marginTop: SPACING.xs },
  dates: { ...FONTS.body, fontSize: 12, lineHeight: 16, marginTop: 2 },
  image: { width: '100%', height: 190, borderRadius: RADIUS.md, marginTop: SPACING.md },
  share: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  shareText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19 },
});
