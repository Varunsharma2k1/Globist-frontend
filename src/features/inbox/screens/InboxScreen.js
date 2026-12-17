import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import FadeIn from '../../../components/FadeIn';
import { useNavigation, useRoute } from '@react-navigation/native';
import Button from '../../../components/Button';
import { useCommunityData } from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, LAYOUT, FONTS } from '../../../theme';
import { useChat } from '../../../hooks/useChat';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { useInboxBadge } from '../../../hooks/useInboxBadge';
import InboxHeader from '../components/InboxHeader';
import ChatRow from '../components/ChatRow';
import * as messageCache from '../../chat/messageCache';
import CommunityRow from '../components/CommunityRow';
import { DEFAULT_TAB, TABS } from '../data/inboxData';

/**
 * InboxScreen Component
 *
 * Two switchable sections: Chats (opens by default) and Communities.
 * Activity (likes, follows, comments, trip updates) has its own screen,
 * opened from the bell at the top right, like Instagram's heart.
 */
// What guests see on each tab (nothing personal is shown until sign-in).
const GUEST_COPY = {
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
  const route = useRoute();
  const [tab, setTab] = useState(DEFAULT_TAB);
  const chat = useChat();
  const { isSignedIn, requireAuth } = useRequireAuth(navigation);
  // Unread Activity count, shown on the bell.
  const { activity: unreadActivity } = useInboxBadge();

  // Tapping the Inbox icon in the nav bar always lands on Chats, whatever
  // tab you left it on, so the screen behaves the same every time.
  React.useEffect(
    () => navigation.addListener('tabPress', () => setTab(DEFAULT_TAB)),
    [navigation]
  );

  // Opening the Inbox with a tab in mind (e.g. a chat push opens Chats):
  // navigate('InboxTab', { tab, at: Date.now() }). `at` changes on every
  // open, so the same tab can be asked for twice.
  const askedTab = route.params?.tab;
  const askedAt = route.params?.at;
  React.useEffect(() => {
    if (askedTab && TABS.some((t) => t.key === askedTab)) setTab(askedTab);
  }, [askedTab, askedAt]);

  // Paging (cursor pages, 30 at a time): scrolled near the bottom of Chats →
  // load the next page. Communities lists only the few you've joined, so it
  // has nothing to page.
  const onScroll = ({ nativeEvent: e }) => {
    const fromBottom = e.contentSize.height - (e.contentOffset.y + e.layoutMeasurement.height);
    if (isSignedIn && tab === 'chat' && fromBottom <= LOAD_MORE_WITHIN_PX) {
      chat.loadMoreConversations();
    }
  };
  const loadingMore = tab === 'chat' && chat.loadingMoreConversations;

  const unreadCountFor = (key) => (isSignedIn && key === 'chat' ? chat.unreadTotal : 0);
  return (
    <View style={styles.container}>
      <InboxHeader
        activeTab={tab}
        onChangeTab={setTab}
        unreadCountFor={unreadCountFor}
        unreadActivity={unreadActivity}
        onPressActivity={() => navigation.navigate('Activity')}
      />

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
        {isSignedIn && (loadingMore || (tab === 'chat' && chat.hasMoreConversations)) && (
          <ActivityIndicator style={{ marginVertical: SPACING.lg }} color={colors.textMuted} />
        )}
      </ScrollView>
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
    // Space between each row card (Chats, Communities).
    list: { gap: SPACING.sm + 4 },
  });
}
