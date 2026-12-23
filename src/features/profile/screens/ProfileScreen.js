import React, { useState } from 'react';
import { View, Text, Alert, Share, RefreshControl, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import {
  UserCircle2,
  Briefcase,
  Heart,
  Clapperboard,
  Wallet,
  UserPen,
  Settings as SettingsIcon,
  LifeBuoy,
  Info,
  LogOut,
  Users,
  BedDouble,
} from 'lucide-react-native';
import Button from '../../../components/Button';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../hooks/useTheme';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { useBookedTripsCount } from '../hooks/useBookedTripsCount';
import { useMyReels } from '../hooks/useMyReels';
import { useAvatarPicker } from '../hooks/useAvatarPicker';
import { useMyFollowCounts } from '../hooks/useMyFollowCounts';
import { SPACING, LAYOUT, FONTS, RADIUS } from '../../../theme';
import ProfileHeaderBar from '../components/ProfileHeaderBar';
import AgencyDashboard from '../../agency/components/AgencyDashboard';
import { useMyAgency } from '../../agency/hooks/useMyAgency';
import ProfileHero, { HeroButton } from '../components/ProfileHero';
import PhotoViewer from '../components/PhotoViewer';
import { QuickAccessGrid, RowGroup } from '../components/ProfileSections';
import ProfilePressable from '../components/ProfilePressable';
import { PROFILE_TYPE } from '../components/profileDesign';

import { APP_VERSION } from '../../settings/data/settingsGroups';

/**
 * ProfileScreen — card layout:
 *   "Profile" title · profile card (avatar, name, bio, real
 *   Trips / Tapes counts) · Quick access (My trips, Saved, My tapes, Wallet)
 *   · Preferences (Edit profile, Settings) · Support (Help, About) · Log out.
 * Every number is real. Guests see a sign-in prompt; agency accounts get
 * their business dashboard (AgencyDashboard).
 */
export default function ProfileScreen({ navigation }) {
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);
  const { user, logout } = useAuth();
  const { wallet } = useTripLedger();
  const tripsCount = useBookedTripsCount();
  const { reels } = useMyReels();
  const avatar = useAvatarPicker();
  const [photoOpen, setPhotoOpen] = useState(false); // your photo, big
  const follow = useMyFollowCounts();
  const myAgency = useMyAgency(user?.role === 'agency');
  // Header floats over the content (translucent); scroll drives its hairline.
  const scrollY = useSharedValue(0);
  const [headerH, setHeaderH] = useState(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const scrollProps = {
    onScroll,
    scrollEventThrottle: 16,
    scrollIndicatorInsets: { top: headerH },
  };
  // Profile-local section heading (shared SectionTitle is left untouched).
  const Section = ({ children }) => (
    <Text style={styles.sectionTitle} accessibilityRole="header">
      {children}
    </Text>
  );

  if (user?.isGuest) {
    return (
      <View style={styles.container}>
        <ProfileHeaderBar onHeight={setHeaderH} />
        <View style={[styles.guest, { paddingTop: headerH }]}>
          <UserCircle2 size={56} color={colors.textMuted} strokeWidth={1.25} />
          <Text style={styles.guestTitle} accessibilityRole="header">
            You&apos;re browsing as a guest
          </Text>
          <Text style={[typography.body, styles.guestBody]}>
            Sign in to book trips, post reels and earn rewards in your wallet.
          </Text>
          <Button
            title="Sign in"
            onPress={() => navigation.navigate('Auth')}
            style={styles.guestBtn}
          />
        </View>
      </View>
    );
  }

  // Agency accounts get their business dashboard (real data from /api/agency).
  if (user?.role === 'agency') {
    return (
      <View style={styles.container}>
        <Animated.ScrollView
          {...scrollProps}
          contentContainerStyle={[styles.agencyContent, { paddingTop: headerH + SPACING.sm }]}
          refreshControl={
            <RefreshControl
              refreshing={myAgency.refreshing}
              onRefresh={myAgency.refresh}
              tintColor={colors.textMuted}
              progressViewOffset={headerH}
            />
          }
        >
          <AgencyDashboard
            navigation={navigation}
            user={user}
            agency={myAgency.agency}
            stats={myAgency.stats}
            kinds={myAgency.kinds}
            stays={myAgency.stays}
            payout={myAgency.payout}
            avatar={avatar}
            loading={myAgency.loading}
            error={myAgency.error}
            onRetry={myAgency.reload}
            logout={logout}
          />
        </Animated.ScrollView>
        <ProfileHeaderBar
          onOpenSettings={() => navigation.navigate('Settings')}
          scrollY={scrollY}
          onHeight={setHeaderH}
        />
      </View>
    );
  }

  const go = (name, params) => () => navigation.navigate(name, params);

  // Share profile: the system share sheet with a link to your profile.
  const shareProfile = () => {
    const link = user?.username ? `https://triptape.app/@${user.username}` : null;
    Share.share({
      message: link
        ? `Check out ${user.name} on TripTape: ${link}`
        : `Check out ${user?.name || 'my'} profile on TripTape`,
    }).catch(() => {});
  };

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You can sign back in anytime.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);

  const quickAccess = [
    {
      id: 'trips',
      Icon: Briefcase,
      title: 'My trips',
      sub: 'Bookings & invoices',
      badge: tripsCount,
      onPress: go('ProfileTrips', { kind: 'booked' }),
    },
    {
      id: 'stays',
      Icon: BedDouble,
      title: 'My stays',
      sub: 'Hostel & stay bookings',
      onPress: go('MyStays'),
    },
    {
      id: 'plans',
      Icon: Users,
      title: 'Trip plans',
      sub: 'Plan with friends: shortlist, vote, decide',
      onPress: go('MyPlans'),
    },
    {
      id: 'saved',
      Icon: Heart,
      title: 'Saved trips',
      sub: 'Trips you ♡ for later',
      onPress: go('ProfileTrips', { kind: 'saved' }),
    },
    {
      id: 'tapes',
      Icon: Clapperboard,
      title: 'My tapes',
      sub: 'Everything you posted',
      badge: reels.length,
      onPress: go('MyReels'),
    },
    {
      id: 'wallet',
      Icon: Wallet,
      title: 'Wallet',
      sub: 'Rewards from your tapes',
      badge: `₹${(wallet.balance || 0).toLocaleString('en-IN')}`,
      onPress: go('Wallet'),
    },
  ];

  const preferences = [
    {
      id: 'edit',
      Icon: UserPen,
      title: 'Edit profile',
      sub: 'Name, bio and home city',
      onPress: go('EditProfile'),
    },
    {
      id: 'settings',
      Icon: SettingsIcon,
      title: 'Settings',
      sub: 'Theme, notifications, devices',
      onPress: go('Settings'),
    },
  ];

  const support = [
    {
      id: 'help',
      Icon: LifeBuoy,
      title: 'Help & support',
      sub: 'FAQs, contact us, report a problem',
      onPress: go('HelpCenter'),
    },
    {
      id: 'about',
      Icon: Info,
      title: 'About TripTape',
      sub: `Version ${APP_VERSION}`,
      onPress: go('About'),
    },
  ];

  return (
    <View style={styles.container}>
      <Animated.ScrollView
        {...scrollProps}
        contentContainerStyle={[styles.content, { paddingTop: headerH + SPACING.sm }]}
        showsVerticalScrollIndicator={false}
      >
        <ProfileHero
          user={user}
          trips={tripsCount}
          tapes={reels.length}
          onPressTrips={go('ProfileTrips', { kind: 'booked' })}
          onPressTapes={go('MyReels')}
          followers={follow.followers}
          following={follow.following}
          onPressFollowers={go('FollowList', { userId: user?._id, kind: 'followers' })}
          onPressFollowing={go('FollowList', { userId: user?._id, kind: 'following' })}
          onPressPhoto={() => setPhotoOpen(true)}
          onPickPhoto={avatar.pick}
          avatarUploading={avatar.uploading}
          actions={
            <>
              <HeroButton label="Edit profile" onPress={go('EditProfile')} />
              <HeroButton label="Share profile" onPress={shareProfile} />
            </>
          }
        />

        <Section>Quick access</Section>
        <QuickAccessGrid items={quickAccess} />

        <Section>Preferences</Section>
        <RowGroup rows={preferences} />

        <Section>Support</Section>
        <RowGroup rows={support} />

        <ProfilePressable
          onPress={confirmLogout}
          style={styles.logout}
          accessibilityRole="button"
          accessibilityLabel="Log out"
        >
          <LogOut size={18} color={colors.error} />
          <Text style={styles.logoutText}>Log out</Text>
        </ProfilePressable>
      </Animated.ScrollView>
      <PhotoViewer
        uri={user?.avatar}
        name={user?.name}
        visible={photoOpen}
        onClose={() => setPhotoOpen(false)}
      />
      {/* Rendered last so it sits above the scrolling content. */}
      <ProfileHeaderBar onOpenSettings={go('Settings')} scrollY={scrollY} onHeight={setHeaderH} />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: SPACING.lg,
      paddingBottom: SPACING.xxl,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    agencyContent: {
      paddingHorizontal: SPACING.lg,
      paddingBottom: SPACING.xxl,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    // Same card shape as the groups above; centred red label, as in iOS Settings.
    logout: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.sm,
      marginTop: SPACING.lg,
      minHeight: 56,
      borderRadius: RADIUS.lg,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: colors.mode === 'dark' ? 0 : 0.05,
      shadowRadius: 16,
      elevation: colors.mode === 'dark' ? 0 : 1,
    },
    logoutText: { ...FONTS.heading, ...PROFILE_TYPE.body, color: colors.error },
    // Size-specific tracking; extra top space separates groups more than items.
    sectionTitle: {
      ...FONTS.heading,
      ...PROFILE_TYPE.sectionTitle,
      color: colors.ink,
      marginTop: SPACING.xl,
      marginBottom: SPACING.sm,
    },
    guestTitle: {
      ...FONTS.display,
      ...PROFILE_TYPE.sectionTitle,
      color: colors.ink,
      textAlign: 'center',
      marginTop: SPACING.md,
    },
    guest: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.xl,
    },
    guestBody: {
      textAlign: 'center',
      marginTop: SPACING.xs,
      ...FONTS.body,
      ...PROFILE_TYPE.body,
      color: colors.text,
    },
    guestBtn: { width: '100%', maxWidth: LAYOUT.contentMaxWidth, marginTop: SPACING.md },
  });
}
