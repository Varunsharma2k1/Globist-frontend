import React, { useMemo } from 'react';
import { useNavigation } from '@react-navigation/native';
import GlassTabBar from './GlassTabBar';

// The tabs, in order, with the labels BottomTabNavigator gives them.
const TABS = [
  { name: 'HomeTab', label: 'Home' },
  { name: 'ExploreTab', label: 'Explore' },
  { name: 'ReelsTab', label: 'Tapes' },
  { name: 'InboxTab', label: 'Inbox' },
  { name: 'ProfileTab', label: 'Profile' },
];

/**
 * The bottom tab bar, for pages opened ON TOP of the tabs (a tape from a
 * notification, someone's profile…). Like Instagram, the bar stays put
 * instead of vanishing, and the tab you came from stays highlighted.
 *
 * Those pages live in the app's main stack, outside the tab navigator, so
 * they don't get a tab bar on their own. This draws the same GlassTabBar,
 * handing it the tabs' current state (read from the stack) and a small
 * navigation object: tapping a tab goes back to the tabs, on that tab.
 *
 *   <StackTabBar />            // at the bottom of the page
 *   <StackTabBar onVideo />    // dark glass, over a playing tape
 */
export default function StackTabBar({ onVideo = false }) {
  const navigation = useNavigation();

  const { state, descriptors, tabNavigation } = useMemo(() => {
    // The tab navigator's own state lives inside the "MainTabs" stack route.
    const tabsRoute = navigation.getState()?.routes?.find((r) => r.name === 'MainTabs');
    const tabState = tabsRoute?.state;
    const routes = TABS.map((t) => {
      const real = tabState?.routes?.find((r) => r.name === t.name);
      return { key: real?.key || t.name, name: t.name };
    });
    const current = tabState?.routes?.[tabState.index ?? 0]?.name;
    const index = Math.max(
      0,
      routes.findIndex((r) => r.name === current)
    );

    const labels = Object.fromEntries(
      routes.map((r) => [
        r.key,
        { options: { tabBarLabel: TABS.find((t) => t.name === r.name).label } },
      ])
    );

    const goToTab = (name) => navigation.navigate('MainTabs', { screen: name });
    return {
      state: { index, routes },
      descriptors: labels,
      tabNavigation: {
        // The bar announces a tap as a 'tabPress' event; here a tap always
        // means "back to the tabs, on this one" (even the highlighted tab,
        // like Instagram), so handle it and tell the bar it's been handled.
        emit: ({ type, target }) => {
          if (type === 'tabPress') {
            const route = routes.find((r) => r.key === target);
            if (route) goToTab(route.name);
          }
          return { defaultPrevented: true };
        },
        navigate: goToTab,
      },
    };
  }, [navigation]);

  return (
    <GlassTabBar
      state={state}
      descriptors={descriptors}
      navigation={tabNavigation}
      onVideo={onVideo}
    />
  );
}
