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
import RatingGate from './src/features/ratings/components/RatingGate';
import { useImmersiveNavBar } from './src/hooks/useImmersiveNavBar';
import { prepareHome } from './src/launch/prepareHome';

// Start loading Home's first screen right away, in parallel with font
// loading; the splash waits for it (see launch/prepareHome, AppNavigator).
prepareHome();

function AppContent() {
  const { colors, resolvedScheme } = useTheme();
  useImmersiveNavBar(); // hide Android's back/home bar; swipe up to peek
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
      </NavigationContainer>
    </TouchIndicator>
  );
}

export default function App() {
  // System font (SF Pro / Roboto): nothing to load before first render.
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
