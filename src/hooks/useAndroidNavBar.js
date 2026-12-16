import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import { navigationRef } from '../navigation/navigationRef';

/**
 * Keeps Android's navigation bar (the gesture handle at the bottom, or the
 * back / home / recents buttons) visible, like every other app.
 *
 * The app used to hide it (immersive mode). Builds made back then still
 * start with it hidden, so show it on launch and again each time the app
 * returns to the foreground. No-op on iOS (its home indicator is always on).
 *
 * It's also shown again after EVERY screen change: a full-screen page (a
 * tape, a video) or a native window opening can hide it, and it must never
 * stay hidden.
 *
 * Screens pad themselves with the safe-area bottom inset (see GlassTabBar),
 * so nothing gets drawn under the bar.
 */
export function useAndroidNavBar() {
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const show = () => NavigationBar.setVisibilityAsync('visible').catch(() => {});
    show();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') show();
    });
    // Every navigation (opening a tape, a profile, switching tabs…).
    const offNav = navigationRef.addListener('state', show);
    return () => {
      sub.remove();
      offNav();
    };
  }, []);
}

export default useAndroidNavBar;
