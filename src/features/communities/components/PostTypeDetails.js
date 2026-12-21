import React from 'react';
import { View, Text, Pressable, Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  MapPin,
  CalendarDays,
  Wallet,
  CircleCheck,
  Clock,
  BadgeCheck,
  Clapperboard,
} from 'lucide-react-native';
import { useCommunityActions } from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { isServerId } from '../../../context/CommunitiesContext';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { tripDates, expiresIn } from '../utils/format';

/**
 * What a post type adds to its card, under the text:
 *   buddy      → "Join my trip": the TripTape trip, date, who's booked, and
 *                "Book this date to join" (see BuddyTrip)
 *   conditions → where, and how long it stays up
 *   question   → "Answered" once the asker picked a best answer
 *   report     → its proof: "Verified trip: <trip>" (a completed booking) or
 *                "From a tape: <place>" (tap to watch it)
 */
export default function PostTypeDetails({ post, first }) {
  if (post.type === 'buddy' && post.buddy) return <BuddyTrip post={post} />;
  if (post.type === 'conditions' && post.place) return <ConditionsInfo post={post} />;
  if (post.type === 'question' && post.acceptedComment) return <Answered />;
  if (post.type === 'report' && post.proof) return <ReportProof proof={post.proof} first={first} />;
  return null;
}

// Black / white with the theme (no green or blue). `first`: nothing above it
// on the card, so no top margin.
function ReportProof({ proof, first }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const navigation = useNavigation();

  if (proof.kind === 'booking') {
    return (
      <View style={[styles.inline, first && styles.flush]}>
        <View style={styles.line}>
          <BadgeCheck size={15} color={colors.ink} />
          <Text style={[styles.lineText, { color: colors.ink }]} numberOfLines={1}>
            Verified trip: <Text style={styles.lineStrong}>{proof.label}</Text>
          </Text>
        </View>
      </View>
    );
  }
  // A tape: readers can watch it and judge for themselves.
  return (
    <Pressable
      style={[styles.inline, first && styles.flush]}
      onPress={() => proof.reel && navigation.navigate('ReelViewer', { reelId: proof.reel })}
      accessibilityRole="button"
      accessibilityLabel="Watch the tape from this trip"
    >
      <View style={styles.line}>
        <Clapperboard size={15} color={colors.ink} />
        <Text style={[styles.lineText, { color: colors.ink }]} numberOfLines={1}>
          From a tape: <Text style={styles.lineStrong}>{proof.label}</Text> · Watch
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * "Join my trip": the TripTape trip, its date, and who's booked. Everything
 * leads to a booking:
 *   - a reader taps "Book this date": that trip opens with this date picked,
 *     and the booking names this post (the author gets the referral)
 *   - once they've booked the same date, "Message u/…" opens a chat
 *   - the author sees how many joined through the post
 * Older posts (no TripTape trip, only dates) just show what they have.
 */
function BuddyTrip({ post }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const navigation = useNavigation();
  const { requestToJoin } = useCommunityActions();
  const { buddy } = post;
  const isTripTape = Boolean(buddy.trip) && isServerId(post.id);
  const date = buddy.startDate ? String(buddy.startDate).slice(0, 10) : null;

  const book = () =>
    navigation.navigate('TripDetail', {
      tripId: buddy.trip,
      date, // picked in advance when they tap Book
      // Carried on to Booking: the server credits the post's author.
      referral: {
        referredBy: post.authorId,
        creatorHandle: post.handle,
        communityPostId: post.id,
      },
    });
  const message = async () => {
    try {
      const conversation = await requestToJoin(post.id);
      if (conversation) navigation.navigate('ChatThread', { conversation });
    } catch (e) {
      Alert.alert("Couldn't open the chat", e.response?.data?.message || 'Try again.');
    }
  };

  const joined = buddy.joined || 0;
  const status = [
    buddy.booked ? `u/${post.handle} has booked` : `u/${post.handle} hasn't booked yet`,
    joined ? `${joined} joined` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.box}>
      {buddy.tripName ? (
        <Line icon={BadgeCheck} text={buddy.tripName} styles={styles} colors={colors} strong />
      ) : null}
      {/* Where: only on older posts. A TripTape trip's name already says it. */}
      {!buddy.trip && post.place ? (
        <Line icon={MapPin} text={post.place} styles={styles} colors={colors} strong />
      ) : null}
      <Line
        icon={CalendarDays}
        text={tripDates(buddy.startDate, buddy.endDate)}
        styles={styles}
        colors={colors}
      />
      {!buddy.trip && buddy.budget ? (
        <Line icon={Wallet} text={buddy.budget} styles={styles} colors={colors} />
      ) : null}

      {isTripTape ? <Text style={styles.requests}>{status}</Text> : null}

      {!isTripTape ? null : post.isMine ? (
        <Text style={styles.requests}>
          {joined
            ? `${joined} ${joined === 1 ? 'person' : 'people'} booked through your post`
            : 'Share your post: people book this date to join you'}
        </Text>
      ) : buddy.bookedByMe ? (
        <Pressable
          style={[styles.join, styles.joinDone]}
          onPress={message}
          accessibilityRole="button"
        >
          <Text style={[styles.joinText, styles.joinDoneText]}>
            You&apos;re booked · Message u/{post.handle}
          </Text>
        </Pressable>
      ) : (
        <Pressable style={styles.join} onPress={book} accessibilityRole="button">
          <Text style={styles.joinText}>Book this date to join</Text>
        </Pressable>
      )}
    </View>
  );
}

function ConditionsInfo({ post }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.inline}>
      <Line icon={MapPin} text={post.place} styles={styles} colors={colors} strong />
      {post.expiresAt ? (
        <Line icon={Clock} text={expiresIn(post.expiresAt)} styles={styles} colors={colors} />
      ) : null}
    </View>
  );
}

function Answered() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.answered}>
      <CircleCheck size={14} color={colors.ink} />
      <Text style={[styles.answeredText, { color: colors.ink }]}>Answered</Text>
    </View>
  );
}

function Line({ icon: Icon, text, styles, colors, strong }) {
  return (
    <View style={styles.line}>
      <Icon size={15} color={colors.textMuted} />
      <Text style={[styles.lineText, strong && styles.lineStrong]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    box: {
      marginTop: SPACING.md,
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
      gap: 6,
    },
    inline: { marginTop: SPACING.sm, gap: 4 },
    flush: { marginTop: 0 },
    line: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    lineText: { ...FONTS.body, fontSize: 14, lineHeight: 19, color: colors.text, flexShrink: 1 },
    lineStrong: { ...FONTS.semibold },
    requests: {
      ...FONTS.semibold,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      marginTop: 6,
    },
    join: {
      marginTop: SPACING.sm,
      paddingVertical: 10,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.ink,
      alignItems: 'center',
    },
    joinText: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.inkContrast },
    joinDone: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.divider },
    joinDoneText: { color: colors.ink },
    answered: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: SPACING.sm,
      paddingHorizontal: SPACING.sm,
      paddingVertical: 2,
      borderRadius: RADIUS.pill,
      borderWidth: 1, // outline only, like the post-type chip
      borderColor: colors.ink,
    },
    answeredText: { ...FONTS.semibold, fontSize: 12, lineHeight: 16 },
  });
}
