import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import ReelBackground from './ReelBackground';

// Thumbnail → video cross-fade. Long enough to read as a soft dissolve
// (not a cut) when a slow video finally starts; ease-out = quick start,
// gentle finish.
const FADE_MS = 320;
const FADE_EASING = Easing.out(Easing.cubic);

/**
 * What a reel shows until its video has a picture: the tone colour, the
 * category art and the thumbnail.
 *
 * It sits ON TOP of the video, not under it. A video view is black until its
 * first frame is decoded, so a thumbnail underneath gets hidden by that black
 * for a moment (the "flick"). On top, it covers the video until ReelItem
 * says the first frame is drawn (`hidden`), then fades out over 320 ms (ease-out).
 *
 * The thumbnail uses expo-image, which keeps images in memory and on disk;
 * useReelPlayerPool prefetches the upcoming reels' thumbnails, so they show
 * at once.
 */
export default function ReelPoster({ reel, tone, hidden }) {
  const opacity = useRef(new Animated.Value(hidden ? 0 : 1)).current;

  useEffect(() => {
    if (hidden) {
      Animated.timing(opacity, {
        toValue: 0,
        duration: FADE_MS,
        easing: FADE_EASING,
        useNativeDriver: true,
      }).start();
    } else {
      opacity.setValue(1); // a new video is loading: cover it again
    }
  }, [hidden, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: tone, opacity }]}
    >
      <ReelBackground imageType={reel.imageType} location={reel.location} />
      {reel.thumbnailUrl ? (
        <Image
          source={reel.thumbnailUrl}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      ) : null}
    </Animated.View>
  );
}
