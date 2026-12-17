import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import FadeIn from '../../../components/FadeIn';
import { useNavigation } from '@react-navigation/native';
import Button from '../../../components/Button';
import { useCommunityData } from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, LAYOUT, FONTS } from '../../../theme';
import { useChat } from '../../../hooks/useChat';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { useNotifications } from '../hooks/useNotifications';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import InboxHeader from '../components/InboxHeader';
import NotificationList from '../components/NotificationList';
import ChatRow from '../components/ChatRow';
import * as messageCache from '../../chat/messageCache';
import CommunityRow from '../components/CommunityRow';
import RateTripSheet from '../../ratings/components/RateTripSheet';
import { useMyRatings } from '../../ratings/hooks/useMyRatings';

/**
 * InboxScreen Component
 *
 * Reddit-style inbox with three switchable sections — Notifications, Chat,
 * and Communities. Replaces the My Trips tab (moved into Profile) so the tab
 * bar's 4th slot covers the app's social/messaging surface instead.
 */
// What guests see on each tab (nothing personal is shown until sign-in).
const GUEST_COPY = {
  notifications: {
    title: 'No notifications',
    body: 'Sign in to see likes, comments, new followers and booking updates.',
  },
  chat: {
    title: 'No chats',
    body: 'Sign in to chat with creators and agencies about your next trip.',
  },
  communities: {
    title: 'No communities',
    body: 'Sign in to join travel clubs and see their posts.',
  },
};

// Start loading the next page this close (px) to the bottom, so it's
// usually there before you reach it.
const LOAD_MORE_WITHIN_PX = 600;

export default function InboxScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const navigation = useNavigation();
  const { joinedCommunities } = useCommunityData();
  const [tab, setTab] = useState('notifications');
  const chat = useChat();
  const { isSignedIn, requireAuth } = useRequireAuth(navigation);
  const {
    notifications,
    loading: notifLoading,
    markRead,
    hasMore: notifHasMore,
    loadingMore: notifLoadingMore,
    loadMore: loadMoreNotifications,
  } = useNotifications(isSignedIn, colors);

  // Paging (cursor pages, 30 at a time): scrolled near the bottom of the tab
  // you're on → load its next page. Communities lists only the few you've
  // joined, so it has nothing to page.
  const onScroll = ({ nativeEvent: e }) => {
    const fromBottom = e.contentSize.height - (e.contentOffset.y + e.layoutMeasurement.height);
    if (!isSignedIn || fromBottom > LOAD_MORE_WITHIN_PX) return;
    if (tab === 'notifications') loadMoreNotifications();
    else if (tab === 'chat') chat.loadMoreConversations();
  };
  const loadingMore =
    (tab === 'notifications' && notifLoadingMore) ||
    (tab === 'chat' && chat.loadingMoreConversations);
  // "How was your trip?" rows open the rating sheet (pre-filled if already rated).
  const { ratings, remember } = useMyRatings();
  const [rateTarget, setRateTarget] = useState(null);
  const openProfile = useOpenProfile();
  // A tape in a notification opens in the Tapes tab, on top of the feed
  // (see usePinnedReel). `openKey`: tapping the same one again jumps back to it.
  const openReel = (n) =>
    navigation.navigate('ReelsTab', { openReelId: n.reelId, thumb: n.thumb, openKey: Date.now() });

  // Looking at the Notifications tab clears its unread dots.
  React.useEffect(() => {
    if (tab === 'notifications' && notifications.some((n) => n.unread)) {
      const t = setTimeout(markRead, 1500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [tab, notifications, markRead]);

  const unreadCountFor = (key) => {
    if (!isSignedIn) return 0;
    if (key === 'notifications') return notifications.filter((n) => n.unread).length;
    if (key === 'chat') return chat.unreadTotal;
    return 0;
  };

  return (
    <View style={styles.container}>
      <InboxHeader activeTab={tab} onChangeTab={setTab} unreadCountFor={unreadCountFor} />

      <ScrollView
        contentContainerStyle={styles.content}
        onScroll={onScroll}
        scrollEventThrottle={100} // ~10 checks a second is plenty
      >
        {/* Switching tabs fades the new tab's content in.
            The gap lives here (not on the ScrollView) because the rows are
            FadeIn's children — gap only spaces out direct children. */}
        <FadeIn key={tab} style={styles.list}>
          {!isSignedIn && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{GUEST_COPY[tab].title}</Text>
              <Text style={styles.emptyBody}>{GUEST_COPY[tab].body}</Text>
              <Button
                title="Sign in"
                onPress={() => requireAuth({ name: 'MainTabs' })}
                style={{ marginTop: SPACING.md, alignSelf: 'stretch' }}
              />
            </View>
          )}

          {isSignedIn && tab === 'notifications' && notifications.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>
                {notifLoading ? 'Loading…' : 'No notifications yet'}
              </Text>
              {!notifLoading && (
                <Text style={styles.emptyBody}>
                  Likes, comments, new followers and booking updates show up here.
                </Text>
              )}
            </View>
          )}

          {isSignedIn && tab === 'notifications' && notifications.length > 0 && (
            <NotificationList
              notifications={notifications}
              // Tap the row: its main action (rate, plan, the tape, or the person).
              rowPress={(n) =>
                n.rate
                  ? () => setRateTarget({ ...n.rate, ...ratings[n.rate.bookingId] })
                  : n.planId
                    ? () => navigation.navigate('Plan', { planId: n.planId })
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

          {tab === 'chat' && isSignedIn && chat.conversations.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>
                {chat.loading ? 'Loading chats…' : chat.error || 'No chats yet'}
              </Text>
              {!chat.loading && (
                <Text style={styles.emptyBody}>
                  Tap Message on a creator or agency profile to start a conversation.
                </Text>
              )}
            </View>
          )}

          {tab === 'chat' &&
            isSignedIn &&
            chat.conversations.map((c) => (
              <ChatRow
                key={c._id}
                chat={c}
                myId={chat.userId}
                typing={chat.typing[c._id]}
                online={c.other?._id && chat.online[String(c.other._id)]}
                // Finger down: start loading its messages if they aren't
                // saved yet (older chats), so they're on the way already.
                onPressIn={() => !messageCache.getCached(c._id) && messageCache.prefetch(c._id)}
                onPress={() => navigation.navigate('ChatThread', { conversation: c })}
              />
            ))}

          {isSignedIn && tab === 'communities' && (
            <>
              {joinedCommunities.length === 0 && (
                <View style={styles.empty}>
                  <Text style={styles.emptyTitle}>No communities yet</Text>
                  <Text style={styles.emptyBody}>
                    Join travel clubs to see their posts and chat with people heading where you are.
                  </Text>
                </View>
              )}
              {joinedCommunities.map((g) => (
                <CommunityRow
                  key={g.id}
                  community={g}
                  onPress={() => navigation.navigate('CommunityDetail', { communityId: g.id })}
                />
              ))}
              <Button
                title="Discover Communities"
                variant={joinedCommunities.length ? 'outline' : 'primary'}
                onPress={() => navigation.navigate('Communities')}
                style={{ marginTop: SPACING.sm }}
              />
            </>
          )}
        </FadeIn>
        {/* Next page on its way (or more to come). */}
        {isSignedIn &&
          (loadingMore ||
            (tab === 'notifications' && notifHasMore && notifications.length > 0) ||
            (tab === 'chat' && chat.hasMoreConversations)) && (
            <ActivityIndicator style={{ marginVertical: SPACING.lg }} color={colors.textMuted} />
          )}
      </ScrollView>
      <RateTripSheet target={rateTarget} onClose={() => setRateTarget(null)} onSaved={remember} />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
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
    content: {
      padding: SPACING.md,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    // Space between each row card (Notifications, Chat, Communities).
    list: { gap: SPACING.sm + 4 },
  });
}
