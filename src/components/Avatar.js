import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { absoluteMediaUrl } from '../utils/mediaUrl';

// The default "no photo yet" look, Instagram-style: a grey person
// silhouette on a light circle. Same in light and dark mode, like Instagram.
const DEFAULT_BG = '#EFEFEF';
const DEFAULT_FG = '#A8A8A8';

/**
 * A round profile photo. With no photo uploaded, shows the default
 * black-and-white silhouette instead.
 *
 *   <Avatar uri={user.avatar} size={44} />
 *
 * `uri` may be a full URL or a server path ("/uploads/…"): both work.
 */
export default function Avatar({ uri, size = 44, style, accessibilityLabel }) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  const src = absoluteMediaUrl(uri);

  if (src) {
    return (
      <Image
        source={{ uri: src }}
        style={[round, { backgroundColor: DEFAULT_BG }, style]}
        contentFit="cover"
        cachePolicy="memory-disk" // the same face shows in many places: load it once
        accessibilityLabel={accessibilityLabel}
      />
    );
  }

  // The silhouette: a round head, and shoulders made from a big circle
  // whose bottom half is cut off by the avatar's round edge.
  const head = size * 0.38;
  const body = size * 0.74;
  return (
    <View
      style={[round, styles.clip, { backgroundColor: DEFAULT_BG }, style]}
      accessibilityLabel={accessibilityLabel}
    >
      <View
        style={{
          position: 'absolute',
          top: size * 0.2,
          left: (size - head) / 2,
          width: head,
          height: head,
          borderRadius: head / 2,
          backgroundColor: DEFAULT_FG,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: size * 0.64,
          left: (size - body) / 2,
          width: body,
          height: body,
          borderRadius: body / 2,
          backgroundColor: DEFAULT_FG,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
