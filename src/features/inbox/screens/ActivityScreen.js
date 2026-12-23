import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Header from '../../../components/Header';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { SPACING, LAYOUT, FONTS } from '../../../theme';
import { useNotifications } from '../hooks/useNotifications';
import NotificationList from '../components/NotificationList';
import RateTripSheet from '../../ratings/components/RateTripSheet';
import { useMyRatings } from '../../ratings/hooks/useMyRatings';

// Start loading the next page this close (px) to the bottom, so it's
// usually there before you reach it.
const LOAD_MORE_WITHIN_PX = 600;

/**
 * ActivityScreen: likes, comments, new followers, trip and booking updates.
 * Opened from the bell at the top right of the Inbox (like Instagram's
 * heart), and by tapping a push notification that isn't a chat message.
 */
export default function ActivityScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const navigation = useNavigation();
  const { isSignedIn, requireAuth } = useRequireAuth(navigation);
  const { notifications, loading, markRead, hasMore, loadingMore, loadMore } = useNotifications(
    isSignedIn,
    colors
  );
  const openProfile = useOpenProfile();

  // "How was your trip?" rows open the rating sheet (pre-filled if already rated).
  const { ratings, remember } = useMyRatings();
  const [rateTarget, setRateTarget] = useState(null);

  // A tape in a notification opens in the Tapes tab, on top of the feed
  // (see usePinnedReel). `openKey`: tapping the same one again jumps back to it.
  const openReel = (n) =>
    navigation.navigate('MainTabs', {
      screen: 'ReelsTab',
      params: { openReelId: n.reelId, thumb: n.thumb, openKey: Date.now() },
    });

  // Looking at this screen for a moment clears the unread dots
  // (and with them the bell's count and the nav bar dot).
  React.useEffect(() => {
    if (notifications.some((n) => n.unread)) {
      const t = setTimeout(markRead, 1500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [notifications, markRead]);

  // Scrolled near the bottom → load the next page (30 at a time).
  const onScroll = ({ nativeEvent: e }) => {
    const fromBottom = e.contentSize.height - (e.contentOffset.y + e.layoutMeasurement.height);
    if (isSignedIn && fromBottom <= LOAD_MORE_WITHIN_PX) loadMore();
  };

  return (
    <View style={styles.container}>
      <Header title="Activity" onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={styles.content}
        onScroll={onScroll}
        scrollEventThrottle={100} // ~10 checks a second is plenty
      >
        {!isSignedIn && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No activity</Text>
            <Text style={styles.emptyBody}>
              Sign in to see likes, comments, new followers and booking updates.
            </Text>
            <Button
              title="Sign in"
              onPress={() => requireAuth({ name: 'Activity' })}
              style={{ marginTop: SPACING.md, alignSelf: 'stretch' }}
            />
          </View>
        )}

        {isSignedIn && notifications.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{loading ? 'Loading…' : 'No activity yet'}</Text>
            {!loading && (
              <Text style={styles.emptyBody}>
                Likes, comments, new followers and booking updates show up here.
              </Text>
            )}
          </View>
        )}

        {isSignedIn && notifications.length > 0 && (
          <NotificationList
            notifications={notifications}
            // Tap the row: its main action (rate, plan, discussion, the tape, or the person).
            rowPress={(n) =>
              n.rate
                ? () => setRateTarget({ ...n.rate, ...ratings[n.rate.bookingId] })
                : n.planId
                  ? () => navigation.navigate('Plan', { planId: n.planId })
                  : n.questionId
                    ? () => navigation.navigate('QuestionDiscussion', { questionId: n.questionId })
                    : n.stays
                      ? () => navigation.navigate('MyStays')
                      : n.reelId
                        ? () => openReel(n)
                        : n.actor?._id
                          ? () => openProfile(n.actor)
                          : undefined
            }
            // Tap the face: that person's profile.
            avatarPress={(n) => {
              // One-off rows have `actor`; grouped rows always have `actors`.
              const person = n.actor?._id ? n.actor : n.people?.[0];
              return person ? () => openProfile(person) : undefined;
            }}
            // Tap the tape thumbnail: open the tape.
            thumbPress={(n) => (n.reelId ? () => openReel(n) : undefined)}
            // Tap a name in the sentence: that person's profile.
            onPressPerson={openProfile}
          />
        )}

        {/* Next page on its way (or more to come). */}
        {isSignedIn && (loadingMore || (hasMore && notifications.length > 0)) && (
          <ActivityIndicator style={{ marginVertical: SPACING.lg }} color={colors.textMuted} />
        )}
      </ScrollView>
      <RateTripSheet target={rateTarget} onClose={() => setRateTarget(null)} onSaved={remember} />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: SPACING.md,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    empty: { alignItems: 'center', paddingVertical: SPACING.xl, paddingHorizontal: SPACING.lg },
    emptyTitle: {
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
      marginBottom: SPACING.xs,
      ...FONTS.heading,
    },
    emptyBody: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      lineHeight: 20,
      ...FONTS.body,
    },
  });
}
