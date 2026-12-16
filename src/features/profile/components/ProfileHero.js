import React from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Camera } from 'lucide-react-native';
import Avatar from '../../../components/Avatar';
import RichText from '../../../components/RichText';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import Skeleton from '../../../components/Skeleton';

const PHOTO = 80;
const RING_GAP = 3; // space between the photo and its thin ring

/**
 * The top of a profile, Instagram-style, on the page's own background (no
 * card): photo on the left; name and counts on the right; then the bio
 * (rich text, exactly as typed) and `actions` (buttons).
 *
 * Your own profile: tap the photo to see it big (`onPressPhoto`); the
 * camera badge picks a new one (`onPickPhoto`).
 */
export default function ProfileHero({
  user,
  trips,
  tapes,
  followers,
  following,
  onPressTrips,
  onPressTapes,
  onPressFollowers,
  onPressFollowing,
  onPressPhoto,
  onPickPhoto,
  avatarUploading,
  title, // the name shown (defaults to user.name)
  tagline, // the bio (defaults to user.bio)
  items, // overrides the four counts: [{ label, value, onPress }]
  statsLoading, // true = numbers not loaded yet: grey placeholders instead of "–"
  actions, // buttons under the bio (Edit profile · Share profile, or Follow · Message)
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const name = title || user?.name || 'Traveller';
  const bio = tagline ?? user?.bio;

  const stats = items || [
    { label: 'Trips', value: trips, onPress: onPressTrips },
    { label: 'Tapes', value: tapes, onPress: onPressTapes },
    { label: 'Followers', value: followers, onPress: onPressFollowers },
    { label: 'Following', value: following, onPress: onPressFollowing },
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <View style={styles.photoWrap}>
          <Pressable
            onPress={onPressPhoto}
            disabled={!onPressPhoto}
            style={({ pressed }) => [styles.ring, pressed && styles.pressed]}
            accessibilityRole="imagebutton"
            accessibilityLabel="View profile photo"
          >
            <Avatar uri={user?.avatar} size={PHOTO} />
            {avatarUploading ? (
              <View style={styles.uploading}>
                <ActivityIndicator color="#FFFFFF" />
              </View>
            ) : null}
          </Pressable>
          {onPickPhoto ? (
            <Pressable
              onPress={onPickPhoto}
              hitSlop={8}
              style={({ pressed }) => [styles.camera, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Upload a new profile photo"
            >
              <Camera size={14} color={colors.inkContrast} strokeWidth={2.4} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.side}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <View style={styles.stats}>
            {stats.map((item) => (
              <Pressable
                key={item.label}
                onPress={item.onPress}
                disabled={!item.onPress}
                style={({ pressed }) => [styles.stat, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${item.value ?? 0} ${item.label}`}
              >
                {statsLoading ? (
                  // Same height as the number, so nothing moves when it arrives.
                  <Skeleton width={26} height={18} radius={5} style={styles.statSkeleton} />
                ) : (
                  <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                    {item.value ?? '–'}
                  </Text>
                )}
                {/* One line, centred; shrinks a touch on narrow phones instead
                    of running into the next count. */}
                <Text
                  style={styles.statLabel}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {statsLoading ? (
        // Bio not loaded yet: two grey lines where it will be.
        <View style={styles.bioSkeleton}>
          <Skeleton width="80%" height={12} radius={6} />
          <Skeleton width="55%" height={12} radius={6} />
        </View>
      ) : bio ? (
        <RichText text={bio} style={styles.bio} />
      ) : null}

      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

/**
 * A grey button under the profile (Edit profile, Share profile, Message…),
 * the only grey on the top of the profile. `filled`: white on black (in
 * dark mode) for the one main action, like Follow.
 */
export function HeroButton({ label, onPress, filled, icon, accessibilityLabel }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: filled ? colors.ink : colors.surfaceMuted },
        pressed && styles.buttonPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
    >
      {icon}
      <Text style={[styles.buttonText, filled && { color: colors.inkContrast }]}>{label}</Text>
    </Pressable>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    wrap: { paddingTop: SPACING.xs },
    top: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
    photoWrap: { width: PHOTO + RING_GAP * 2 + 3, height: PHOTO + RING_GAP * 2 + 3 },
    // A thin ring around the photo, a few points out (like a story ring,
    // but quiet: no colour).
    ring: {
      padding: RING_GAP,
      borderRadius: PHOTO,
      borderWidth: 1.5,
      borderColor: colors.divider,
      overflow: 'hidden',
    },
    uploading: {
      ...StyleSheet.absoluteFill,
      margin: RING_GAP,
      borderRadius: PHOTO / 2,
      backgroundColor: 'rgba(0,0,0,0.45)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    camera: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.ink,
      borderWidth: 2.5,
      borderColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.6 },
    side: { flex: 1, gap: SPACING.sm + 2 },
    name: {
      ...FONTS.heading,
      fontSize: 17,
      lineHeight: 22,
      color: colors.ink,
    },
    // Equal columns, each centred: the number over its label, Instagram-style.
    stats: { flexDirection: 'row' },
    stat: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
    statValue: {
      ...FONTS.display,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
      fontVariant: ['tabular-nums'],
    },
    statSkeleton: { marginVertical: 2.5 },
    statLabel: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      marginTop: 1,
    },
    bio: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.ink,
      marginTop: SPACING.md,
    },
    bioSkeleton: { gap: 6, marginTop: SPACING.md },
    actions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md },
    button: {
      flex: 1,
      height: 38,
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    // Pressed: shrinks a touch and dims, so a tap feels physical.
    buttonPressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
    buttonText: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.ink },
  });
}
