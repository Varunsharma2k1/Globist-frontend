import React, { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useReducedMotion } from '../theme/apple';
import { useTheme } from '../hooks/useTheme';

import SplashScreen, { SPLASH_EXIT_MS } from '../screens/SplashScreen';
import AuthScreen from '../screens/AuthScreen';
import ForgotPasswordScreen from '../features/auth/screens/ForgotPasswordScreen';
import EditProfileScreen from '../features/profile/screens/EditProfileScreen';
import FollowListScreen from '../features/profile/screens/FollowListScreen';
import ChangePasswordScreen from '../features/settings/screens/ChangePasswordScreen';
import HelpCenterScreen from '../features/support/screens/HelpCenterScreen';
import ReportProblemScreen from '../features/support/screens/ReportProblemScreen';
import LegalScreen from '../features/support/screens/LegalScreen';
import AboutScreen from '../features/support/screens/AboutScreen';
import BottomTabNavigator from './BottomTabNavigator';
import TripDetailScreen from '../screens/TripDetailScreen';
import BookingScreen from '../screens/BookingScreen';
import PostReelScreen from '../screens/PostReelScreen';
import MenuScreen from '../screens/MenuScreen';
import CreatorProfileScreen from '../screens/CreatorProfileScreen';
import AgencyProfileScreen from '../screens/AgencyProfileScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ProfileTripsScreen from '../features/profile/screens/ProfileTripsScreen';
import MyReelsScreen from '../features/profile/screens/MyReelsScreen';
import ReelViewerScreen from '../features/profile/screens/ReelViewerScreen';
import AgencyPackagesScreen from '../features/agency/screens/AgencyPackagesScreen';
import AgencySetupScreen from '../features/agency/screens/AgencySetupScreen';
import PayoutDetailsScreen from '../features/agency/screens/PayoutDetailsScreen';
import AgencyTripEditorScreen from '../features/agency/screens/AgencyTripEditorScreen';
import AgencyBookingsScreen from '../features/agency/screens/AgencyBookingsScreen';
import CommunitiesScreen from '../features/communities/screens/CommunitiesScreen';
import CommunityDetailScreen from '../features/communities/screens/CommunityDetailScreen';
import PostReplyScreen from '../features/communities/screens/PostReplyScreen';
import PostDetailScreen from '../features/communities/screens/PostDetailScreen';
import ModQueueScreen from '../features/communities/screens/ModQueueScreen';
import PaymentHistoryScreen from '../features/agency/screens/PaymentHistoryScreen';
import InvoiceScreen from '../features/agency/screens/InvoiceScreen';
import WalletScreen from '../features/wallet/screens/WalletScreen';
import ChatThreadScreen from '../features/chat/screens/ChatThreadScreen';
import GroupInfoScreen from '../features/chat/screens/GroupInfoScreen';
import ActivityScreen from '../features/inbox/screens/ActivityScreen';
import IndiaMapScreen from '../features/indiaMap/screens/IndiaMapScreen';
import RegionHubScreen from '../features/regionHub/screens/RegionHubScreen';
import FactDetailScreen from '../features/facts/screens/FactDetailScreen';
import QuestionDiscussionScreen from '../features/home/discussion/QuestionDiscussionScreen';
import HappeningListScreen from '../features/home/screens/HappeningListScreen';
import HappeningDetailScreen from '../features/happening/screens/HappeningDetailScreen';
import RegionSectionListScreen from '../features/regionHub/screens/RegionSectionListScreen';
import SpotScreen from '../features/regionHub/screens/SpotScreen';
import TripSearchScreen from '../features/tripSearch/screens/TripSearchScreen';
import MyPlansScreen from '../features/plans/screens/MyPlansScreen';
import StayScreen from '../features/stays/screens/StayScreen';
import MyStaysScreen from '../features/stays/screens/MyStaysScreen';
import StayBookingScreen from '../features/stays/screens/StayBookingScreen';
import StaySearchScreen from '../features/stays/screens/StaySearchScreen';
import HostStaysScreen from '../features/stays/screens/HostStaysScreen';
import HostStayBookingsScreen from '../features/stays/screens/HostStayBookingsScreen';
import StayEditorScreen from '../features/stays/screens/StayEditorScreen';
import PlanScreen from '../features/plans/screens/PlanScreen';
import PlanJoinScreen from '../features/plans/screens/PlanJoinScreen';
import PassJoinScreen from '../features/profile/screens/PassJoinScreen';
import AccountTypeModal from '../features/auth/components/AccountTypeModal';
import { useAuth } from '../hooks/useAuth';

const Stack = createNativeStackNavigator();

// The splash is on screen for exactly 2.5 s, loaded or not: the intro, then
// its zoom into purple (SPLASH_EXIT_MS). Home keeps preloading behind it
// (prepareHome, started in App.js) and finishes on screen if it needs longer.
const SPLASH_TOTAL_MS = 2500;

// iOS: the system push (new screen slides over, the old one drifts back a
// little and dims; swipe from the left edge to go back). Android: the same
// iOS-style push from react-native-screens instead of Material's full slide.
const PUSH = Platform.select({ ios: 'default', android: 'ios_from_right' });
// Things you create or sign in to rise as a sheet, like iOS compose screens.
const SHEET = {
  presentation: Platform.OS === 'ios' ? 'modal' : 'card',
  animation: 'slide_from_bottom',
};
// Writing a reply: rises like a sheet but covers the whole screen (Twitter-style).
const REPLY = { presentation: 'card', animation: 'slide_from_bottom' };
// Full-screen media fades in, like opening a photo.
const MEDIA = { animation: 'fade', animationDuration: 220 };

/**
 * The app opens straight into the tabs — there is no sign-in gate. Without
 * a session the user is a guest (`user.isGuest`, see AuthContext), and
 * actions that need an account (booking, posting a reel) open the "Auth"
 * sign-in sheet instead (see useRequireAuth). Signing in or out keeps the
 * same screen set, so the user stays where they were.
 */
export default function AppNavigator() {
  const { user, loading } = useAuth();
  // Launch: a fixed 2.5 s splash (see SPLASH_TOTAL_MS).
  const [splashTimeUp, setSplashTimeUp] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  useEffect(() => {
    const timer = setTimeout(() => setSplashTimeUp(true), SPLASH_TOTAL_MS - SPLASH_EXIT_MS);
    return () => clearTimeout(timer);
  }, []);
  const reduceMotion = useReducedMotion(); // Reduce Motion: quick cross-fades only
  const { colors } = useTheme();

  return (
    <>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: reduceMotion ? 'fade' : PUSH,
          animationDuration: 350, // iOS only; Android uses the system timing
          gestureEnabled: true,
          // Paint every screen (and the gap a back swipe reveals) in the theme colour.
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {loading || !introDone ? (
          <Stack.Screen name="Splash">
            {() => <SplashScreen ready={splashTimeUp && !loading} onDone={finishIntro} />}
          </Stack.Screen>
        ) : (
          <Stack.Group>
            <Stack.Screen
              name="MainTabs"
              component={BottomTabNavigator}
              options={{ animation: 'fade' }} // splash -> app
            />
            <Stack.Screen name="TripDetail" component={TripDetailScreen} />
            <Stack.Screen name="FactDetail" component={FactDetailScreen} />
            <Stack.Screen name="QuestionDiscussion" component={QuestionDiscussionScreen} />
            <Stack.Screen name="Booking" component={BookingScreen} />
            <Stack.Screen
              name="PostReel"
              component={PostReelScreen}
              options={reduceMotion ? undefined : SHEET}
            />
            <Stack.Screen name="Menu" component={MenuScreen} />
            <Stack.Screen name="CreatorProfile" component={CreatorProfileScreen} />
            <Stack.Screen name="AgencyProfile" component={AgencyProfileScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="ProfileTrips" component={ProfileTripsScreen} />
            <Stack.Screen name="Communities" component={CommunitiesScreen} />
            <Stack.Screen name="CommunityDetail" component={CommunityDetailScreen} />
            <Stack.Screen name="PostDetail" component={PostDetailScreen} />
            <Stack.Screen name="ModQueue" component={ModQueueScreen} />
            <Stack.Screen
              name="PostReply"
              component={PostReplyScreen}
              // Full screen, rising from the bottom like a compose screen.
              options={reduceMotion ? undefined : REPLY}
            />
            <Stack.Screen name="MyReels" component={MyReelsScreen} />
            <Stack.Screen
              name="ReelViewer"
              component={ReelViewerScreen}
              // From a grid it fades in like a photo; from a notification
              // (`transition: 'push'`) it slides in like every other page.
              options={({ route }) => (route.params?.transition === 'push' ? {} : MEDIA)}
            />
            <Stack.Screen name="AgencyPackages" component={AgencyPackagesScreen} />
            <Stack.Screen name="AgencySetup" component={AgencySetupScreen} />
            <Stack.Screen name="PayoutDetails" component={PayoutDetailsScreen} />
            <Stack.Screen name="AgencyTripEditor" component={AgencyTripEditorScreen} />
            <Stack.Screen name="AgencyBookings" component={AgencyBookingsScreen} />
            <Stack.Screen name="PaymentHistory" component={PaymentHistoryScreen} />
            <Stack.Screen name="Invoice" component={InvoiceScreen} />
            <Stack.Screen name="Wallet" component={WalletScreen} />
            <Stack.Screen name="IndiaMap" component={IndiaMapScreen} />
            <Stack.Screen name="ChatThread" component={ChatThreadScreen} />
            <Stack.Screen name="GroupInfo" component={GroupInfoScreen} />
            <Stack.Screen name="Activity" component={ActivityScreen} />
            <Stack.Screen name="RegionHub" component={RegionHubScreen} />
            <Stack.Screen name="HappeningList" component={HappeningListScreen} />
            <Stack.Screen name="HappeningDetail" component={HappeningDetailScreen} />
            <Stack.Screen name="RegionSection" component={RegionSectionListScreen} />
            <Stack.Screen name="RegionSpot" component={SpotScreen} />
            <Stack.Screen name="TripSearch" component={TripSearchScreen} />
            <Stack.Screen name="MyPlans" component={MyPlansScreen} />
            <Stack.Screen name="Stay" component={StayScreen} />
            <Stack.Screen name="StaySearch" component={StaySearchScreen} />
            <Stack.Screen name="MyStays" component={MyStaysScreen} />
            <Stack.Screen name="StayBooking" component={StayBookingScreen} />
            <Stack.Screen name="HostStays" component={HostStaysScreen} />
            <Stack.Screen name="HostStayBookings" component={HostStayBookingsScreen} />
            <Stack.Screen name="StayEditor" component={StayEditorScreen} />
            <Stack.Screen name="Plan" component={PlanScreen} />
            <Stack.Screen name="PlanJoin" component={PlanJoinScreen} />
            <Stack.Screen name="PassJoin" component={PassJoinScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="FollowList" component={FollowListScreen} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
            <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
            <Stack.Screen name="ReportProblem" component={ReportProblemScreen} />
            <Stack.Screen name="Legal" component={LegalScreen} />
            <Stack.Screen name="About" component={AboutScreen} />
            {/* Sign-in sheet for guests (see useRequireAuth). */}
            <Stack.Screen name="Auth" component={AuthScreen} options={SHEET} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </Stack.Group>
        )}
      </Stack.Navigator>
      {user?.needsAccountType && <AccountTypeModal />}
    </>
  );
}
