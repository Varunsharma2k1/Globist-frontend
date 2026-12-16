import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../hooks/useAuth';
import { useSettings } from '../hooks/useSettings';
import { warmUpReels } from '../features/reels/reelsWarmup';

import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import ReelsScreen from '../screens/ReelsScreen';
import InboxScreen from '../screens/InboxScreen';
import ProfileScreen from '../screens/ProfileScreen';
import GlassTabBar from './GlassTabBar';

// Tabs switch instantly (no fade), like Instagram: the screen is just there.

const Tab = createBottomTabNavigator();

// Wait this long after the tabs appear before warming up the Reels tab, so
// Home's own requests and pictures go first.
const WARM_UP_AFTER_MS = 1500;

/** Gets the Reels tab ready in the background (see features/reels/reelsWarmup.js). */
function useReelsWarmUp() {
  const { user } = useAuth();
  const { settings } = useSettings();
  const userId = user?._id ?? null;
  const dataSaver = Boolean(settings?.toggles?.dataSaver);

  useEffect(() => {
    let idle;
    const timer = setTimeout(() => {
      // …and when the JS thread is idle (no animation or render running), so
      // nothing stutters. `timeout`: run within 2 s even if it never goes idle.
      // (InteractionManager did this before; React Native 0.88 removed it.)
      idle = requestIdleCallback(() => warmUpReels({ userId, withVideo: !dataSaver }), {
        timeout: 2000,
      });
    }, WARM_UP_AFTER_MS);
    return () => {
      clearTimeout(timer);
      if (idle != null) cancelIdleCallback(idle);
    };
  }, [userId, dataSaver]);
}

// Load Explore, Inbox and Profile in the background this long after the
// tabs appear (once the phone is idle), so a first tap on them is instant.
const PRELOAD_AFTER_MS = 2000;

/**
 * True once it's time to load the other tabs in the background.
 *
 * Why wait instead of loading everything at launch: Home is what people see
 * first, so it gets the network and the phone to itself. A couple of
 * seconds later, the other tabs load quietly, and by the time someone taps
 * one it's already there. Reels is left out on purpose: its video players
 * are heavy, and it already gets ready on its own (useReelsWarmUp).
 */
function usePreloadTabs() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idle;
    const timer = setTimeout(() => {
      idle = requestIdleCallback(() => setReady(true), { timeout: 2000 });
    }, PRELOAD_AFTER_MS);
    return () => {
      clearTimeout(timer);
      if (idle != null) cancelIdleCallback(idle);
    };
  }, []);
  return ready;
}

export default function BottomTabNavigator() {
  useReelsWarmUp();
  // `lazy: true` = don't build the tab until it's opened. Flipping it to
  // false later makes the navigator build those tabs right then, hidden.
  const lazy = !usePreloadTabs();
  return (
    <Tab.Navigator
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        // A hidden tab doesn't re-render while you're elsewhere (it catches
        // up when you come back), so switching tabs never waits on it.
        freezeOnBlur: true,
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen
        name="ExploreTab"
        component={ExploreScreen}
        options={{ tabBarLabel: 'Explore', lazy }}
      />
      <Tab.Screen name="ReelsTab" component={ReelsScreen} options={{ tabBarLabel: 'Tapes' }} />
      <Tab.Screen
        name="InboxTab"
        component={InboxScreen}
        options={{ tabBarLabel: 'Inbox', lazy }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ tabBarLabel: 'Profile', lazy }}
      />
    </Tab.Navigator>
  );
}
