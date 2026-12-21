import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  BackHandler,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { Portal } from '../../../components/Portal';
import { FONTS, SPACING } from '../../../theme';

/**
 * A post's photos full screen, on black: swipe left / right between them.
 * Opens at `index`; the X or Android back closes it. Drawn with <Portal>
 * (over the whole app, same window), like the app's other sheets.
 */
export default function PostPhotoViewer({ photos, index, visible, onClose }) {
  if (!visible) return null;
  return (
    <Portal>
      <Viewer photos={photos} start={index || 0} onClose={onClose} />
    </Portal>
  );
}

function Viewer({ photos, start, onClose }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(start);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  return (
    <View style={[StyleSheet.absoluteFill, styles.root]}>
      <FlatList
        data={photos}
        keyExtractor={(uri) => uri}
        horizontal
        pagingEnabled
        initialScrollIndex={start}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <Image
            source={{ uri: item }}
            style={{ width, height }}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        )}
      />

      <View style={[styles.top, { top: insets.top + SPACING.sm }]}>
        <Text style={styles.count}>
          {photos.length > 1 ? `${current + 1} / ${photos.length}` : ''}
        </Text>
        <Pressable
          onPress={onClose}
          hitSlop={10}
          style={styles.close}
          accessibilityRole="button"
          accessibilityLabel="Close photos"
        >
          <X size={22} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: '#000000' },
  top: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  count: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: '#FFFFFF' },
  close: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
