import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { BadgeCheck, MapPin } from 'lucide-react-native';
import Avatar from '../../../components/Avatar';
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
        <Avatar uri={user?.avatar} size={AVATAR - 8} />
        {avatarUploading ? (
          <View style={styles.busy}>
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : null}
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
  busy: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: AVATAR / 2,
    backgroundColor: 'rgba(0,0,0,0.35)',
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
