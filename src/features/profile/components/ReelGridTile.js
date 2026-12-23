import React, { useEffect, useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { Play, Heart } from 'lucide-react-native';
import { getCoverImage } from '../../../data/coverImages';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';

/** One square-ish tile in the My Posts grid: a frame from the video, a play badge and the like count. */
export default function ReelGridTile({
  reel,
  width,
  aspect = 4 / 3,
  onPress,
  onLongPress,
  children,
}) {
  const { colors } = useTheme();
  const [uri, setUri] = useState(reel.thumbnailUrl || null);

  useEffect(() => {
    // Server-made thumbnail (R2): use it, no need to download the video.
    if (reel.thumbnailUrl) {
      setUri(reel.thumbnailUrl);
      return undefined;
    }
    let active = true;
    VideoThumbnails.getThumbnailAsync(reel.mediaUrl, { time: 1000 })
      .then((thumb) => active && setUri(thumb.uri))
      // Couldn't read a frame (offline / unsupported): use the location photo.
      .catch(() => active && setUri(getCoverImage(reel)));
    return () => {
      active = false;
    };
  }, [reel]);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={[styles.tile, { width, height: width * aspect, backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
      accessibilityLabel={reel.caption || 'Open tape'}
    >
      {uri ? <Image source={{ uri }} style={styles.image} /> : null}
      <View style={styles.playBadge}>
        <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
      </View>
      <View style={styles.likes}>
        <Heart size={12} color="#FFFFFF" fill="#FFFFFF" />
        <Text style={styles.likesText}>{reel.likes ?? 0}</Text>
      </View>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  playBadge: { position: 'absolute', top: 8, right: 8 },
  likes: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  likesText: {
    ...FONTS.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowRadius: 3,
  },
});
