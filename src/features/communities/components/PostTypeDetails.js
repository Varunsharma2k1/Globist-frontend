import React from 'react';
import { View, Text, Pressable, Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MapPin, CalendarDays, Wallet, BadgeCheck } from 'lucide-react-native';
import { useCommunityActions } from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { tripDates } from '../utils/format';
import { isTripTapeBuddy, openBuddyTrip } from '../utils/buddy';

/**
 * The trip box on a "Join my trip" post's page: the TripTape trip, date,
 * who's booked, and "Book this date to join" (see BuddyTrip). Other post
 * types show their extras as small text (PostCardParts).
 */
export default function PostTypeDetails({ post }) {
  if (post.type === 'buddy' && post.buddy) return <BuddyTrip post={post} />;
  return null;
}

/**
 * "Join my trip": the TripTape trip, its date, and who's booked. Everything
 * leads to a booking:
 *   - a reader taps "Book this date": that trip opens with this date picked,
 *     and the booking names this post (the author gets the referral)
 *   - once they've booked the same date, "Message …" opens a chat
 *   - the author sees how many joined through the post
 * Older posts (no TripTape trip, only dates) just show what they have.
 */
function BuddyTrip({ post }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const navigation = useNavigation();
  const { requestToJoin } = useCommunityActions();
  const { buddy } = post;
  const isTripTape = isTripTapeBuddy(post);
  // The trip opens with this date picked; the booking credits the author.
  const book = () => openBuddyTrip(navigation, post);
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
    buddy.booked ? `${post.handle} has booked` : `${post.handle} hasn't booked yet`,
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
          accessibilityLabel={`Message ${post.handle}`}
        >
          <Text style={[styles.joinText, styles.joinDoneText]}>
            You&apos;re booked · Message {post.handle}
          </Text>
        </Pressable>
      ) : (
        <Pressable
          style={styles.join}
          onPress={book}
          accessibilityRole="button"
          accessibilityLabel="Book this date to join"
        >
          <Text style={styles.joinText}>Book this date to join</Text>
        </Pressable>
      )}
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
      minHeight: 44,
      justifyContent: 'center',
      paddingVertical: 10,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.ink,
      alignItems: 'center',
    },
    joinText: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.inkContrast },
    joinDone: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.divider },
    joinDoneText: { color: colors.ink },
  });
}
