import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import PhotoCarousel from '../../../components/PhotoCarousel';
import { BlurView } from 'expo-blur';
import { ArrowLeft, Pencil, MapPin, ImagePlus } from 'lucide-react-native';
import VerifiedBadge from '../../../components/VerifiedBadge';
import PartnerBadge from '../../../components/PartnerBadge';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import { useTopInset } from '../../../hooks/useTopInset';

const HERO_HEIGHT = 240;
const BAR_HEIGHT = 56; // the back / edit row, when there's no photo under it

/**
 * The business's photos as a swipeable header (a stays business: its
 * property's photos, up to 10), with the name, verified tick and location in
 * their own block BELOW it, so they're always readable whatever the photo.
 *
 * No photos = no header photo at all (never a stock landscape that isn't
 * theirs): just the back / edit row. `onAddPhotos` (owner only) shows a
 * panel there that leads to where photos are added. Edit shows for the owner.
 */
export default function AgencyHero({
  agency,
  photos: photoList = [],
  onBack,
  onEdit,
  onAddPhotos,
}) {
  const { colors } = useTheme();
  const topInset = useTopInset();
  const { width } = useWindowDimensions();
  const photos = photoList.map(absoluteMediaUrl).filter(Boolean);
  const has = photos.length > 0;

  const buttons = (
    <View style={[styles.topRow, { top: topInset + SPACING.sm }]}>
      <RoundButton icon={ArrowLeft} label="Go back" onPress={onBack} />
      {onEdit ? <RoundButton icon={Pencil} label="Edit profile" onPress={onEdit} /> : null}
    </View>
  );

  return (
    <View>
      {has ? (
        <View
          style={[
            styles.hero,
            { height: HERO_HEIGHT + topInset, backgroundColor: colors.surfaceMuted },
          ]}
        >
          {/* Slides on its own, loops, pauses when swiped; dots show where you are. */}
          <PhotoCarousel
            photos={photos}
            width={width}
            height={HERO_HEIGHT + topInset}
            label={`${agency.name} photo`}
          />
          <View style={styles.scrim} pointerEvents="none" />
          {buttons}
        </View>
      ) : (
        <View style={{ height: BAR_HEIGHT + topInset }}>{buttons}</View>
      )}

      {!has && onAddPhotos ? (
        <Pressable
          onPress={onAddPhotos}
          style={({ pressed }) => [
            styles.addPhotos,
            { borderColor: colors.divider, backgroundColor: colors.surfaceMuted },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Add photos of your property"
        >
          <ImagePlus size={22} color={colors.ink} />
          <Text style={[styles.addTitle, { color: colors.ink }]}>Add photos of your place</Text>
          <Text style={[styles.addHint, { color: colors.textMuted }]}>
            Add them to your property. They show at the top of this page.
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.titleWrap}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, { color: colors.ink }]} numberOfLines={2}>
            {agency.name}
          </Text>
          {agency.isVerified ? <VerifiedBadge size={20} /> : null}
        </View>
        <PartnerBadge kinds={agency.kinds} verified={agency.isVerified} style={styles.badges} />
        {agency.location ? (
          <View style={styles.locationRow}>
            <MapPin size={13} color={colors.textMuted} />
            <Text style={[styles.location, { color: colors.textMuted }]}>{agency.location}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function RoundButton({ icon: Icon, label, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <BlurView intensity={40} tint="dark" style={styles.round}>
        <Icon size={20} color="#FFFFFF" />
      </BlurView>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: '100%',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  // Light scrim only so the back / edit buttons stay visible on bright photos.
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  addPhotos: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.xs,
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    gap: 4,
  },
  addTitle: { ...FONTS.semibold, fontSize: 15, marginTop: 4 },
  addHint: { ...FONTS.body, fontSize: 13 },
  pressed: { opacity: 0.8 },
  topRow: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  round: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleWrap: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    flexShrink: 1,
    ...FONTS.heading,
    fontSize: 28,
    lineHeight: 34,
  },
  badges: { marginTop: SPACING.sm },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: SPACING.xs,
  },
  location: {
    ...FONTS.body,
    fontSize: 14,
    lineHeight: 19,
  },
});
