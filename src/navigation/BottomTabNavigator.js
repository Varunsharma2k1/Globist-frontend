import React, { useEffect } from 'react';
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
import { withFocusFade } from './FocusFade';

// Created once (not per render) so screens keep their state.
const Home = withFocusFade(HomeScreen);
const Explore = withFocusFade(ExploreScreen);
const Inbox = withFocusFade(InboxScreen);
const Profile = withFocusFade(ProfileScreen);
// Tapes stays instant: video should appear immediately, full-bleed.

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

export default function BottomTabNavigator() {
  useReelsWarmUp();
  return (
    <Tab.Navigator
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="HomeTab" component={Home} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="ExploreTab" component={Explore} options={{ tabBarLabel: 'Explore' }} />
      <Tab.Screen name="ReelsTab" component={ReelsScreen} options={{ tabBarLabel: 'Tapes' }} />
      <Tab.Screen name="InboxTab" component={Inbox} options={{ tabBarLabel: 'Inbox' }} />
      <Tab.Screen name="ProfileTab" component={Profile} options={{ tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}
