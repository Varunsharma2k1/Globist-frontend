import React from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Button from '../../../components/Button';
import { useCommunityData } from '../../../hooks/useCommunities';
import { useTheme } from '../../../hooks/useTheme';
import { useChat } from '../../../hooks/useChat';
import { SPACING, LAYOUT, FONTS } from '../../../theme';
import * as messageCache from '../../chat/messageCache';
import ChatRow from './ChatRow';
import CommunityRow from './CommunityRow';

/**
 * The two pages of the Inbox pager (see InboxScreen). Each is its own
 * vertical list, so each keeps its own scroll position when you swipe away
 * and back.
 */

// What guests see on each page (nothing personal is shown until sign-in).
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

// Start loading the next page of chats this close (px) to the bottom, so
// it's usually there before you reach it.
const LOAD_MORE_WITHIN_PX = 600;

/** A page: fixed width (one screen), scrolls up and down. */
function Page({ width, onScroll, children }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <ScrollView
      style={{ width }}
      contentContainerStyle={styles.content}
      onScroll={onScroll}
      scrollEventThrottle={100} // ~10 checks a second is plenty
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.list}>{children}</View>
    </ScrollView>
  );
}

function Empty({ title, body, children }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
      {children}
    </View>
  );
}

function GuestEmpty({ tab, onSignIn }) {
  return (
    <Empty title={GUEST_COPY[tab].title} body={GUEST_COPY[tab].body}>
      <Button
        title="Sign in"
        onPress={onSignIn}
        style={{ marginTop: SPACING.md, alignSelf: 'stretch' }}
      />
    </Empty>
  );
}

export function ChatsPage({ width, isSignedIn, onSignIn }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const chat = useChat();

  // Scrolled near the bottom → load the next page of chats (30 at a time).
  const onScroll = ({ nativeEvent: e }) => {
    const fromBottom = e.contentSize.height - (e.contentOffset.y + e.layoutMeasurement.height);
    if (isSignedIn && fromBottom <= LOAD_MORE_WITHIN_PX) chat.loadMoreConversations();
  };

  if (!isSignedIn) {
    return (
      <Page width={width}>
        <GuestEmpty tab="chat" onSignIn={onSignIn} />
      </Page>
    );
  }
  return (
    <Page width={width} onScroll={onScroll}>
      {chat.conversations.length === 0 && (
        <Empty
          title={chat.loading ? 'Loading chats…' : chat.error || 'No chats yet'}
          body={
            chat.loading
              ? null
              : 'Tap Message on a creator or agency profile to start a conversation.'
          }
        />
      )}
      {chat.conversations.map((c, i) => (
        <ChatRow
          key={c._id}
          divider={i < chat.conversations.length - 1}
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
      {/* Next page on its way (or more to come). */}
      {(chat.loadingMoreConversations || chat.hasMoreConversations) && (
        <ActivityIndicator style={{ marginVertical: SPACING.lg }} color={colors.textMuted} />
      )}
    </Page>
  );
}

export function CommunitiesPage({ width, isSignedIn, onSignIn }) {
  const navigation = useNavigation();
  const { joinedCommunities } = useCommunityData();

  if (!isSignedIn) {
    return (
      <Page width={width}>
        <GuestEmpty tab="communities" onSignIn={onSignIn} />
      </Page>
    );
  }
  return (
    <Page width={width}>
      {joinedCommunities.length === 0 && (
        <Empty
          title="No communities yet"
          body="Join travel clubs to see their posts and chat with people heading where you are."
        />
      )}
      {joinedCommunities.map((g, i) => (
        <CommunityRow
          key={g.id}
          divider={i < joinedCommunities.length - 1}
          community={g}
          onPress={() => navigation.navigate('CommunityDetail', { communityId: g.id })}
        />
      ))}
      <Button
        title="Discover Communities"
        variant={joinedCommunities.length ? 'outline' : 'primary'}
        onPress={() => navigation.navigate('Communities')}
        style={{ marginTop: SPACING.md, marginHorizontal: SPACING.sm }}
      />
    </Page>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    content: {
      paddingHorizontal: SPACING.sm,
      paddingTop: SPACING.sm,
      paddingBottom: SPACING.xl,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    // Flat rows (chats, communities): each has its own padding and hairline.
    list: { gap: 0 },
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
