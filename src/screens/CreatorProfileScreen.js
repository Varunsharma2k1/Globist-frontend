import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { setStatusBarStyle } from 'expo-status-bar';
import { AlwaysDark } from '../context/ThemeContext';
import { MapPin, Clapperboard } from 'lucide-react-native';
import Header from '../components/Header';
import StackTabBar from '../navigation/StackTabBar';
import ProfileHero, { HeroButton } from '../features/profile/components/ProfileHero';
import { SectionTitle } from '../features/profile/components/ProfileSections';
import ReelGridTile from '../features/profile/components/ReelGridTile';
import FadeIn from '../components/FadeIn';
import Skeleton from '../components/Skeleton';
import { getPublicProfile } from '../api/follows';
import { getUserReels } from '../api/reels';
import { useFollow, isServerUserId } from '../context/FollowContext';
import { SPACING, FONTS, LAYOUT, RADIUS } from '../theme';
import { useTheme } from '../hooks/useTheme';
import { useRequireAuth } from '../hooks/useRequireAuth';

const GAP = 4; // tight gap suits the sharp tiles

/** "Manali, Himachal Pradesh" -> "Manali" (the tag on each tape card). */
const placeOf = (reel) =>
  String(reel.location || '')
    .split(',')[0]
    .trim();

/**
 * Someone else's profile, always black and white like Instagram's (in light
 * mode too): the profile card (avatar, name, bio, Tapes / Followers /
 * Following), Follow + Message, then their tapes in a two-column grid.
 * Route params: { creator }.
 */
export default function CreatorProfileScreen(props) {
  const { resolvedScheme } = useTheme(); // the app's own theme, outside AlwaysDark
  // Black page: white status bar icons while it's on screen, then back to
  // the app theme's when you leave.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle(resolvedScheme === 'dark' ? 'light' : 'dark');
    }, [resolvedScheme])
  );
  return (
    <AlwaysDark>
      <CreatorProfile {...props} />
    </AlwaysDark>
  );
}

function CreatorProfile({ route, navigation }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { width } = useWindowDimensions();
  const { creator } = route.params || {};
  const creatorId = creator?._id;
  const real = isServerUserId(creatorId);
  const [profile, setProfile] = useState(null);
  const [reels, setReels] = useState(null);
  const { meId, isFollowing, toggle } = useFollow();
  const { requireAuth } = useRequireAuth(navigation);
  const isMe = real && String(creatorId) === meId;

  // Your own profile lives in the Profile tab (with edit, wallet, trips…).
  useEffect(() => {
    if (isMe) navigation.navigate('MainTabs', { screen: 'ProfileTab' });
  }, [isMe, navigation]);

  useFocusEffect(
    useCallback(() => {
      if (!real) {
        setReels([]);
        return undefined;
      }
      let alive = true;
      getPublicProfile(creatorId)
        .then((data) => alive && setProfile(data))
        // Failed: stop the placeholders and show "–" (keep anything already loaded).
        .catch(() => alive && setProfile((prev) => prev || {}));
      getUserReels(creatorId)
        .then((list) => alive && setReels(list))
        .catch(() => alive && setReels((prev) => prev || []));
      return () => {
        alive = false;
      };
    }, [creatorId, real])
  );

  // A TripTape partner (approved business owner): their business page is
  // their profile, not a traveller page. Swap in place, no extra back step.
  const business = !isMe ? profile?.business : null;
  useEffect(() => {
    if (business?._id) navigation.replace('AgencyProfile', { agency: business });
  }, [business, navigation]);

  const person = profile?.user || creator || {};
  const name = person.name || creator?.creatorHandle || 'Traveller';
  const first = name.replace('@', '').split(/[\s_]/)[0];
  const following = real && isFollowing(creatorId);

  const onFollow = async () => {
    if (!requireAuth({ name: 'CreatorProfile', params: route.params })) return;
    const result = await toggle(creatorId);
    if (result) setProfile((p) => (p ? { ...p, followers: result.followers } : p));
  };

  const openChat = () => {
    const params = { userId: creatorId, title: name };
    if (requireAuth({ name: 'ChatThread', params })) navigation.navigate('ChatThread', params);
  };

  const openList = (kind) => {
    if (requireAuth({ name: 'CreatorProfile', params: route.params })) {
      navigation.push('FollowList', { userId: creatorId, kind });
    }
  };

  const tagline = [person.bio, person.location ? `📍 ${person.location}` : null]
    .filter(Boolean)
    .join('\n');

  const gridWidth = Math.min(width, LAYOUT.contentMaxWidth) - SPACING.lg * 2;
  const tileWidth = Math.floor((gridWidth - GAP) / 2);

  return (
    <View style={styles.container}>
      <Header title={creator?.creatorHandle || name} onBack={() => navigation.goBack()} />
      <ScrollView
        // No safe-area padding here: the tab bar below already keeps clear of it.
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.xxl }]}
        showsVerticalScrollIndicator={false}
      >
        <ProfileHero
          user={person}
          title={name}
          tagline={tagline || 'Exploring India, one tape at a time.'}
          actions={
            real && !isMe ? (
              <>
                <HeroButton
                  label={following ? 'Following' : 'Follow'}
                  filled={!following} // the one bright button until you follow
                  onPress={onFollow}
                />
                <HeroButton
                  label="Message"
                  onPress={openChat}
                  accessibilityLabel={`Message ${first}`}
                />
              </>
            ) : null
          }
          // Name and photo show at once (they came with the tap); only the
          // numbers wait, as grey placeholders.
          statsLoading={real && profile === null}
          items={
            real
              ? [
                  { label: 'Tapes', value: profile?.tapes },
                  {
                    label: 'Followers',
                    value: profile?.followers,
                    onPress: () => openList('followers'),
                  },
                  {
                    label: 'Following',
                    value: profile?.following,
                    onPress: () => openList('following'),
                  },
                ]
              : []
          }
        />

        <SectionTitle>Tapes</SectionTitle>

        {reels === null ? (
          // Tile-shaped placeholders hold the layout, so the grid doesn't jump in.
          <View style={styles.grid}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={styles.tile}>
                <Skeleton width={tileWidth} height={Math.round((tileWidth * 4) / 3)} radius={0} />
              </View>
            ))}
          </View>
        ) : !reels.length ? (
          <FadeIn style={[styles.card, styles.empty]}>
            <Clapperboard size={24} color={colors.textMuted} strokeWidth={1.5} />
            <Text style={styles.emptyText}>When {first} posts a tape, it shows up here.</Text>
          </FadeIn>
        ) : (
          <FadeIn style={styles.grid}>
            {reels.map((reel, index) => (
              <View key={reel._id} style={styles.tile}>
                <ReelGridTile
                  reel={reel}
                  width={tileWidth}
                  aspect={4 / 3}
                  onPress={() => navigation.push('ReelViewer', { reels, startIndex: index })}
                >
                  {placeOf(reel) ? (
                    <View style={styles.placeTag} pointerEvents="none">
                      <MapPin size={11} color="#FFFFFF" />
                      <Text style={styles.placeTagText} numberOfLines={1}>
                        {placeOf(reel)}
                      </Text>
                    </View>
                  ) : null}
                </ReelGridTile>
              </View>
            ))}
          </FadeIn>
        )}
      </ScrollView>
      {/* The bottom tab bar stays, like Instagram. */}
      <StackTabBar />
    </View>
  );
}

function getStyles(colors) {
  const dark = colors.mode === 'dark';
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.md,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    // Same card as your own profile's sections.
    card: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: dark ? 0 : 0.05,
      shadowRadius: 16,
      elevation: dark ? 0 : 1,
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    tile: { overflow: 'hidden' }, // sharp rectangles, no rounded corners
    placeTag: {
      position: 'absolute',
      left: SPACING.sm,
      top: SPACING.sm,
      maxWidth: '75%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: SPACING.sm,
      paddingVertical: 4,
      borderRadius: RADIUS.pill,
      backgroundColor: 'rgba(0,0,0,0.45)',
    },
    placeTagText: {
      flexShrink: 1,
      ...FONTS.heading,
      fontSize: 12,
      lineHeight: 16,
      color: '#FFFFFF',
    },
    empty: { alignItems: 'center', gap: SPACING.sm, padding: SPACING.lg },
    emptyText: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      textAlign: 'center',
    },
  });
}
