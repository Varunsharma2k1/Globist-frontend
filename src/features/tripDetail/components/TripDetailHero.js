import React, { useRef, useState } from 'react';
import { View, Animated, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { ArrowLeft, Heart, Send } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS } from '../../../theme';
import { getCoverImage } from '../../../data/coverImages';
import { useTopInset } from '../../../hooks/useTopInset';
import PhotoCarousel from '../../../components/PhotoCarousel';

const HERO_HEIGHT = 300;

// imageType → pastel token, used behind the photo while it loads.
const PASTEL_FOR = { beach: 'beach', snow: 'beach', desert: 'desert' };

/**
 * Top of the trip page: the agency's photos as a looping carousel, or (for
 * trips without photos) the same cover the trip's Explore card shows, with
 * floating back, share (to chats / apps) and save buttons.
 */
export default function TripDetailHero({ trip, onBack, saved, onToggleSave, onShare }) {
  const { colors } = useTheme();
  const topInset = useTopInset();
  const [failed, setFailed] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;
  const pastel = colors.pastel[PASTEL_FOR[trip.imageType] || 'mountain'];
  const uri = getCoverImage(trip);
  const { width } = useWindowDimensions();
  const photos = trip.photos || [];

  return (
    <View style={[styles.hero, { height: HERO_HEIGHT + topInset, backgroundColor: pastel.bg }]}>
      {photos.length ? (
        <PhotoCarousel photos={photos} width={width} height={HERO_HEIGHT + topInset} />
      ) : uri && !failed ? (
        <Animated.Image
          source={{ uri }}
          style={[StyleSheet.absoluteFill, { opacity: fade }]}
          resizeMode="cover"
          onLoad={() =>
            Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }).start()
          }
          onError={() => setFailed(true)}
        />
      ) : null}
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={[styles.backWrap, { top: topInset + SPACING.sm }]}
      >
        <BlurView intensity={40} tint="dark" style={styles.back}>
          <ArrowLeft size={20} color={colors.white} />
        </BlurView>
      </TouchableOpacity>
      {onShare ? (
        <TouchableOpacity
          onPress={onShare}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Share trip"
          style={[
            styles.saveWrap,
            { top: topInset + SPACING.sm, right: SPACING.md + (onToggleSave ? 48 : 0) },
          ]}
        >
          <BlurView intensity={40} tint="dark" style={styles.back}>
            <Send size={19} color={colors.white} style={styles.sendIcon} />
          </BlurView>
        </TouchableOpacity>
      ) : null}
      {onToggleSave ? (
        <TouchableOpacity
          onPress={onToggleSave}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from saved trips' : 'Save trip'}
          accessibilityState={{ selected: Boolean(saved) }}
          style={[styles.saveWrap, { top: topInset + SPACING.sm }]}
        >
          <BlurView intensity={40} tint="dark" style={styles.back}>
            <Heart
              size={20}
              color={saved ? '#FF5A5F' : colors.white}
              fill={saved ? '#FF5A5F' : 'transparent'}
            />
          </BlurView>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: '100%',
    overflow: 'hidden',
  },
  backWrap: {
    position: 'absolute',
    left: SPACING.md,
  },
  saveWrap: {
    position: 'absolute',
    right: SPACING.md,
  },
  sendIcon: { marginLeft: -2, marginTop: 1 }, // the plane looks centred
  back: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    // Fallback tint where native blur isn't available.
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
  },
});
