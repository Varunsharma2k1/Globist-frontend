import './src/devLogFilters'; // first: hides known, harmless dev warnings (see file)
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';

import { AuthProvider } from './src/context/AuthContext';
import { SettingsProvider } from './src/context/SettingsContext';
import { CommunitiesProvider } from './src/context/CommunitiesContext';
import { TripLedgerProvider } from './src/context/TripLedgerContext';
import { ChatProvider } from './src/context/ChatContext';
import { FollowProvider } from './src/context/FollowContext';
import { ReelEngagementProvider } from './src/features/reels/context/ReelEngagementContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { useTheme } from './src/hooks/useTheme';
import { useSettings } from './src/hooks/useSettings';
import TouchIndicator from './src/components/TouchIndicator';
import AppNavigator from './src/navigation/AppNavigator';
import { navigationRef } from './src/navigation/navigationRef';
import { useDeepLinks } from './src/navigation/deepLinks';
import { usePushTaps } from './src/navigation/pushTaps';
import { useSharedVideo } from './src/navigation/shareIntent';
import RatingGate from './src/features/ratings/components/RatingGate';
import UploadProgressBanner from './src/features/postReel/components/UploadProgressBanner';
import { PortalHost } from './src/components/Portal';
import { ConfirmDialogHost } from './src/components/ConfirmDialog';
import EnvironmentBadge from './src/components/EnvironmentBadge';
import { useAndroidNavBar } from './src/hooks/useAndroidNavBar';
import { useRootBackground } from './src/hooks/useRootBackground';
import { prepareHome } from './src/launch/prepareHome';
import { loadFonts } from './src/theme/typography';
import { configureVideoCache } from './src/features/reels/videoCache';
import { startUploadNotifications } from './src/features/postReel/uploadNotification';

// Start loading Home's first screen and the fonts right away, behind the
// splash (see launch/prepareHome, theme/typography, AppNavigator).
prepareHome();
loadFonts(); // Nunito + Inter; done well before the 2.5 s splash ends
configureVideoCache(); // before any video player exists (see reels/videoCache)
startUploadNotifications(); // "Posting your tape" in the status bar (see postReel/uploadNotification)

function AppContent() {
  const { colors, resolvedScheme } = useTheme();
  useAndroidNavBar(); // keep Android's gesture bar / back-home buttons visible
  useRootBackground(colors.background); // no white flicker under screens when going back
  useDeepLinks(); // triptape://plans/join/<token>, /plans/<id>, /regions/<key>
  usePushTaps(); // tapping a push opens Chats or the Activity screen
  useSharedVideo(); // Share → TripTape from another app opens "Post a tape" with that video
  const { settings } = useSettings();

  const navTheme = {
    ...(resolvedScheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(resolvedScheme === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.divider,
      primary: colors.ink,
    },
  };

  return (
    <TouchIndicator enabled={settings.toggles.showTouches}>
      <NavigationContainer ref={navigationRef} theme={navTheme}>
        <StatusBar
          style={resolvedScheme === 'dark' ? 'light' : 'dark'}
          backgroundColor={colors.background}
        />
        <AppNavigator />
        {/* Tagged a tape? Rate that trip before carrying on. */}
        <RatingGate />
        {/* Sheets drawn over every screen in the app's own window (see components/Portal). */}
        <PortalHost />
        {/* "Are you sure?" dialogs in the app's own look (components/ConfirmDialog). */}
        <ConfirmDialogHost />
        {/* "TEST" label in the TripTape Test app only (components/EnvironmentBadge). */}
        <EnvironmentBadge />
        {/* Posting a tape? Its upload progress, on top of every screen. */}
        <UploadProgressBanner />
      </NavigationContainer>
    </TouchIndicator>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <ThemeProvider>
            <SettingsProvider>
              <CommunitiesProvider>
                <TripLedgerProvider>
                  <ChatProvider>
                    <FollowProvider>
                      <ReelEngagementProvider>
                        <AppContent />
                      </ReelEngagementProvider>
                    </FollowProvider>
                  </ChatProvider>
                </TripLedgerProvider>
              </CommunitiesProvider>
            </SettingsProvider>
          </ThemeProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
