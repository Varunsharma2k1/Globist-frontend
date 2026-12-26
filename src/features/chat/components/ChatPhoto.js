import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { ImageOff, RotateCw } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';

const MAX_W = 240;
const MIN_H = 120;
const MAX_H = 320;

/** Box size from the photo's own shape, kept within chat-friendly bounds. */
function boxFor(image) {
  const w = image?.width;
  const h = image?.height;
  if (!w || !h) return { width: MAX_W, height: 240 };
  const height = Math.round((MAX_W * h) / w);
  return { width: MAX_W, height: Math.max(MIN_H, Math.min(MAX_H, height)) };
}

/**
 * A photo in a chat bubble. While it's being sent: the picked file from the
 * phone, dimmed, with a spinner (tap to retry if it failed). Once sent:
 * the server's expiring link, cached by the MESSAGE id, so it's downloaded
 * once even though the link itself changes over time.
 * @param {{ message: object, mine: boolean, onOpen: Function, onRetry: Function }} props
 */
export default function ChatPhoto({ message, mine, onOpen, onRetry, onLongPress }) {
  const { colors } = useTheme();
  const image = message.image;
  const box = boxFor(image);
  const sending = message.status === 'sending';
  const failed = message.status === 'failed';
  // A just-sent photo keeps showing the phone's copy: no flash while the
  // server's copy loads.
  const uri = image?.localUri || absoluteMediaUrl(image?.url);
  const radius = { borderBottomRightRadius: mine ? 6 : 18, borderBottomLeftRadius: mine ? 18 : 6 };
  const bg = colors.mode === 'dark' ? '#2C2C2E' : '#F2F2F7';

  if (!image) {
    return (
      <PressableScale
        onLongPress={onLongPress}
        delayLongPress={350}
        style={[
          styles.box,
          styles.center,
          radius,
          { width: 160, height: 100, backgroundColor: bg },
        ]}
      >
        <ImageOff size={22} color={colors.textMuted} />
      </PressableScale>
    );
  }

  return (
    <PressableScale
      onPress={() => (failed ? onRetry(message) : !sending && uri && onOpen(uri))}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={[styles.box, radius, box, { backgroundColor: bg }]}
      accessibilityRole="imagebutton"
      accessibilityLabel={failed ? 'Photo not sent, tap to retry' : 'Open photo'}
    >
      {uri ? (
        <Image
          source={{ uri, cacheKey: message.status ? undefined : `chat-photo-${message._id}` }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          cachePolicy="disk"
        />
      ) : null}
      {sending || failed ? (
        <View style={[StyleSheet.absoluteFill, styles.center, styles.veil]}>
          {failed ? <RotateCw size={24} color="#FFFFFF" /> : <ActivityIndicator color="#FFFFFF" />}
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 18, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  veil: { backgroundColor: 'rgba(0,0,0,0.3)' },
});
