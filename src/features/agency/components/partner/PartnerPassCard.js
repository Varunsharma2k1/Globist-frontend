import React from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { BadgeCheck, Clock, Camera } from 'lucide-react-native';
import ProfilePressable from '../../../profile/components/ProfilePressable';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS, TYPE } from '../../../../theme';
import { partnerCard } from './partnerCard';

/**
 * Partner pass: logo, name, verified state, partner ID and since.
 * Tap the card = public page; tap the logo = add / change the photo.
 */
export default function PartnerPassCard({ pass, logo, onPress, onPickPhoto, uploading }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const a11y = `${pass.name}, TripTape partner, ${pass.verified ? 'verified' : 'verification pending'}, ID ${pass.code}`;

  return (
    <ProfilePressable
      style={styles.card}
      scale={0.98}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityHint="Opens your public page"
    >
      <View style={styles.top}>
        <Text style={styles.brand}>TRIPTAPE PARTNER</Text>
        <View style={[styles.chip, !pass.verified && { backgroundColor: colors.accentSoft }]}>
          {pass.verified ? (
            <BadgeCheck size={14} color={colors.verified} />
          ) : (
            <Clock size={13} color={colors.accent} />
          )}
          <Text style={styles.chipText}>{pass.verified ? 'Verified' : 'Verification pending'}</Text>
        </View>
      </View>

      <View style={styles.middle}>
        <Pressable
          onPress={onPickPhoto}
          disabled={!onPickPhoto || uploading}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={logo ? 'Change business photo' : 'Add business photo'}
        >
          <View style={styles.logo}>
            {logo ? (
              <Image
                source={{ uri: logo }}
                style={styles.logoImg}
                contentFit="cover"
                transition={150}
              />
            ) : (
              <Text style={styles.letter}>{(pass.name || '?').charAt(0).toUpperCase()}</Text>
            )}
            {uploading ? (
              <View style={styles.uploading}>
                <ActivityIndicator color={colors.white} />
              </View>
            ) : null}
          </View>
          {onPickPhoto && !uploading ? (
            <View style={styles.camera}>
              <Camera size={11} color={colors.inkContrast} strokeWidth={2.4} />
            </View>
          ) : null}
        </Pressable>
        <View style={styles.names}>
          <Text style={styles.name} numberOfLines={1}>
            {pass.name}
          </Text>
          {pass.subtitle ? (
            <Text style={styles.sub} numberOfLines={1}>
              {pass.subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.foot}>
        <Text style={styles.meta} selectable>
          {pass.code ? `ID · ${pass.code}` : 'Partner ID coming soon'}
        </Text>
        {pass.since ? <Text style={styles.meta}>Since {pass.since}</Text> : null}
      </View>
    </ProfilePressable>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    card: { ...partnerCard(colors), padding: SPACING.md + 4 },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.sm,
    },
    brand: {
      ...FONTS.heading,
      ...TYPE.caption,
      letterSpacing: 1.2,
      color: colors.accent,
      flexShrink: 1,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.pill,
      paddingVertical: 4,
      paddingHorizontal: SPACING.sm + 2,
    },
    chipText: { ...FONTS.heading, ...TYPE.caption, color: colors.ink },
    middle: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginTop: SPACING.md },
    logo: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    logoImg: { width: '100%', height: '100%' },
    uploading: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.feature.onPhoto,
    },
    camera: {
      position: 'absolute',
      right: -2,
      bottom: -2,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: colors.ink,
      borderWidth: 2,
      borderColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    letter: { ...FONTS.display, ...TYPE.title, color: colors.ink },
    names: { flex: 1 },
    name: { ...FONTS.display, ...TYPE.title, color: colors.ink },
    sub: { ...FONTS.body, ...TYPE.subhead, color: colors.textMuted, marginTop: 2 },
    foot: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: SPACING.md,
      paddingTop: SPACING.sm + 4,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.divider,
    },
    meta: { ...FONTS.body, ...TYPE.caption, color: colors.textMuted },
  });
}
