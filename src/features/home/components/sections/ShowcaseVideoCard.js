import React, { useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { VideoView } from 'expo-video';
import { Image } from 'expo-image';
import { useTheme } from '../../../../hooks/useTheme';
import { HOW_IT_WORKS_VIDEO, HOW_IT_WORKS_POSTER } from '../../data/howItWorks';
import { useTapeAutoplay } from './useTapeAutoplay';
import SectionTitle from './SectionTitle';
import { PAD, T } from './layout';

const PLACEHOLDER = require('../../../../../assets/home/valley-of-flowers.jpg');

/** The video, muted and looping while on screen (poster until it loads). */
function Player({ scrollBus }) {
  const ref = useRef(null);
  const { player, showVideo } = useTapeAutoplay({
    url: HOW_IT_WORKS_VIDEO,
    viewRef: ref,
    scrollBus,
  });
  return (
    <View ref={ref} collapsable={false} style={StyleSheet.absoluteFill}>
      {showVideo ? (
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
        />
      ) : null}
    </View>
  );
}

/**
 * "How TripTape works": a short animated video of what the app does. Until
 * the video is set (data/howItWorks.js) it shows a photo and "Video coming soon".
 */
export default function ShowcaseVideoCard({ scrollBus }) {
  const { colors } = useTheme();
  const f = colors.feature;
  return (
    <View>
      <SectionTitle title="How TripTape works" />
      <View
        style={[styles.card, { backgroundColor: f.placeholder }]}
        accessible
        accessibilityLabel={
          HOW_IT_WORKS_VIDEO ? 'How TripTape works, video' : 'How TripTape works. Video coming soon'
        }
      >
        <Image
          transition={200}
          source={HOW_IT_WORKS_VIDEO ? HOW_IT_WORKS_POSTER : PLACEHOLDER}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        {HOW_IT_WORKS_VIDEO ? (
          <Player scrollBus={scrollBus} />
        ) : (
          <View style={[styles.veil, { backgroundColor: f.onPhoto }]}>
            <View style={[styles.pill, { borderColor: f.line }]}>
              <Text style={[T.tag, { color: f.text }]}>VIDEO COMING SOON</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 16:9 to match the video, so nothing is cropped.
  card: { aspectRatio: 16 / 9, borderRadius: 26, overflow: 'hidden', marginHorizontal: PAD },
  veil: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  pill: {
    paddingHorizontal: 14,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: 'center',
  },
});
