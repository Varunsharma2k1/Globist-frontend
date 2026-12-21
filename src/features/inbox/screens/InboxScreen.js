import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../../hooks/useTheme';
import { useChat } from '../../../hooks/useChat';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { useInboxBadge } from '../../../hooks/useInboxBadge';
import { useReducedMotion } from '../../../theme/apple';
import InboxHeader from '../components/InboxHeader';
import { ChatsPage, CommunitiesPage } from '../components/InboxPages';
import { DEFAULT_TAB, TABS } from '../data/inboxData';

/**
 * InboxScreen Component
 *
 * Two top-level tabs, Chats (opens by default) and Communities. Switch by
 * tapping a tab or by swiping left/right: the pages sit side by side in a
 * horizontal pager (a paging ScrollView), one screen wide each.
 *
 * Activity (likes, follows, comments, trip updates) has its own screen,
 * opened from the bell at the top right, like Instagram's heart.
 */
const indexOf = (key) =>
  Math.max(
    0,
    TABS.findIndex((t) => t.key === key)
  );

export default function InboxScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const navigation = useNavigation();
  const route = useRoute();
  const chat = useChat();
  const { isSignedIn, requireAuth } = useRequireAuth(navigation);
  const { activity: unreadActivity } = useInboxBadge(); // count on the bell
  const reduceMotion = useReducedMotion();

  const [tab, setTab] = useState(DEFAULT_TAB);
  // Page width = the pager's own width (the screen's, until it's measured).
  const { width: screenWidth } = useWindowDimensions();
  const [pageWidth, setPageWidth] = useState(screenWidth);

  // How far the pager has scrolled, in pages (0 = Chats, 1 = Communities).
  // Updated on the UI thread every frame, so the tab underline follows
  // your finger while you swipe.
  const progress = useSharedValue(indexOf(DEFAULT_TAB));
  const onPagerScroll = useAnimatedScrollHandler((e) => {
    if (pageWidth > 0) progress.value = e.contentOffset.x / pageWidth;
  });

  // Move the pager to a tab (tap on a tab, nav icon, link).
  const pagerRef = useRef(null);
  const goToTab = useCallback(
    (key, animated = true) => {
      setTab(key);
      pagerRef.current?.scrollTo({
        x: indexOf(key) * pageWidth,
        animated: animated && !reduceMotion,
      });
    },
    [pageWidth, reduceMotion]
  );

  // A swipe settled on a page: that page's tab is now the active one.
  const onSwipeEnd = (e) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    const key = TABS[index]?.key;
    if (key && key !== tab) setTab(key);
  };

  // Pager measured (first layout, rotation, resize): put the current tab
  // in view. Also covers a tab asked for before the pager had a size, which
  // some phones ignore.
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const onPagerLayout = (e) => {
    const width = e.nativeEvent.layout.width;
    setPageWidth(width);
    pagerRef.current?.scrollTo({ x: indexOf(tabRef.current) * width, animated: false });
    progress.value = indexOf(tabRef.current);
  };

  // Tapping the Inbox icon in the nav bar always lands on Chats, whatever
  // tab you left it on, so the screen behaves the same every time.
  useEffect(
    () => navigation.addListener('tabPress', () => goToTab(DEFAULT_TAB, false)),
    [navigation, goToTab]
  );

  // Opening the Inbox with a tab in mind (e.g. a chat push opens Chats):
  // navigate('InboxTab', { tab, at: Date.now() }). `at` changes on every
  // open, so the same tab can be asked for twice.
  const askedTab = route.params?.tab;
  const askedAt = route.params?.at;
  useEffect(() => {
    if (askedTab && TABS.some((t) => t.key === askedTab)) goToTab(askedTab, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askedTab, askedAt]);

  const unreadCountFor = (key) => (isSignedIn && key === 'chat' ? chat.unreadTotal : 0);
  const onSignIn = () => requireAuth({ name: 'MainTabs' });

  return (
    <View style={styles.container}>
      <InboxHeader
        activeTab={tab}
        onChangeTab={(key) => goToTab(key)}
        unreadCountFor={unreadCountFor}
        progress={progress}
        unreadActivity={unreadActivity}
        onPressActivity={() => navigation.navigate('Activity')}
      />

      <Animated.ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled // stops on whole pages only
        showsHorizontalScrollIndicator={false}
        bounces={false} // no rubber-band past Chats or Communities
        overScrollMode="never"
        directionalLockEnabled // a mostly-vertical drag scrolls the list, not the pager
        onScroll={onPagerScroll}
        scrollEventThrottle={16} // every frame, for a smooth underline
        onMomentumScrollEnd={onSwipeEnd}
        onLayout={onPagerLayout}
        style={styles.pager}
      >
        <ChatsPage width={pageWidth} isSignedIn={isSignedIn} onSignIn={onSignIn} />
        <CommunitiesPage width={pageWidth} isSignedIn={isSignedIn} onSignIn={onSignIn} />
      </Animated.ScrollView>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    pager: { flex: 1 },
  });
}
