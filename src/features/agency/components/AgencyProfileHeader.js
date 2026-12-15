import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { BadgeCheck, MapPin, Camera } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import { getCoverImage } from '../../../data/coverImages';

const COVER_H = 150;
const AVATAR = 88;

/**
 * Top of an agency's Profile tab: its background photo, its profile photo
 * (the account photo, used across the app) and the agency name once, with
 * the verified tick. Tap the photo to change it; tap the background to edit
 * the business profile.
 */
export default function AgencyProfileHeader({
  agency,
  user,
  onPressAvatar,
  avatarUploading,
  onPressCover,
}) {
  const { colors } = useTheme();
  const cover = agency.coverUrl
    ? absoluteMediaUrl(agency.coverUrl)
    : getCoverImage({ _id: agency._id || agency.name, imageType: agency.imageTypes?.[0] });
  const avatar = user?.avatar ? absoluteMediaUrl(user.avatar) : null;
  const city = (agency.location || '').split(',')[0].trim();

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onPressCover}
        style={[styles.cover, { backgroundColor: colors.surfaceMuted }]}
        accessibilityRole="button"
        accessibilityLabel="Edit business profile and background photo"
      >
        {cover ? (
          <Image
            source={{ uri: cover }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        ) : null}
      </Pressable>

      <Pressable
        onPress={onPressAvatar}
        style={[styles.avatar, { backgroundColor: colors.surface, borderColor: colors.background }]}
        accessibilityRole="button"
        accessibilityLabel="Change profile photo"
      >
        {avatar ? (
          <Image source={{ uri: avatar }} style={styles.avatarImg} contentFit="cover" />
        ) : (
          <Text style={[styles.initial, { color: colors.ink }]}>
            {(agency.name || '?')[0].toUpperCase()}
          </Text>
        )}
        {avatarUploading ? (
          <View style={styles.busy}>
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : null}
        <View style={[styles.cam, { backgroundColor: colors.ink, borderColor: colors.background }]}>
          <Camera size={12} color={colors.inkContrast} strokeWidth={2.4} />
        </View>
      </Pressable>

      <View style={styles.nameRow}>
        <Text style={[styles.name, { color: colors.heading }]} numberOfLines={2}>
          {agency.name}
        </Text>
        {agency.isVerified ? <BadgeCheck size={20} color={colors.verified} /> : null}
      </View>
      {city ? (
        <View style={styles.cityRow}>
          <MapPin size={13} color={colors.textMuted} />
          <Text style={[styles.city, { color: colors.textMuted }]} numberOfLines={1}>
            {city}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  cover: { width: '100%', height: COVER_H, borderRadius: 24, overflow: 'hidden' },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: 4,
    marginTop: -AVATAR / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: { width: '100%', height: '100%', borderRadius: AVATAR / 2 },
  initial: { ...FONTS.display, fontSize: 32, lineHeight: 38 },
  busy: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: AVATAR / 2,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cam: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  name: { ...FONTS.display, fontSize: 22, lineHeight: 28, textAlign: 'center', flexShrink: 1 },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  city: { ...FONTS.body, fontSize: 13 },
});
