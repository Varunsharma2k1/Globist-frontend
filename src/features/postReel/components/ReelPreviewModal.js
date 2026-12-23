import React from 'react';
import { View, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import ReelItem from '../../../components/ReelItem';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING } from '../../../theme';
import { useTopInset } from '../../../hooks/useTopInset';

/**
 * Full-screen Instagram-style preview of the reel being composed, reusing
 * the real ReelItem component so it renders exactly like a published reel
 * (video, caption, creator info, like/comment/share rail) at zero values.
 *
 * `muted` / `onToggleMute` are the form's own "Sound on / off" choice, not a
 * separate player setting: tapping the speaker here changes whether the
 * tape is posted with sound, and the preview card follows.
 */
export default function ReelPreviewModal({ visible, onClose, reel, muted, onToggleMute }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const topInset = useTopInset();

  return (
    // Fades in like the app's other full-screen media (see AppNavigator's
    // MEDIA); the stock slide was abrupt on Android.
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.reelTone.default }}>
        {reel && (
          // No fixed height: fill the modal, whose real size can differ from
          // the window's on Android with translucent system bars.
          <ReelItem
            reel={reel}
            bottomInset={insets.bottom}
            isActive={visible}
            muted={muted}
            onToggleMute={onToggleMute}
            onCreatorPress={() => {}}
          />
        )}
        <TouchableOpacity
          style={[styles.closeBtn, { top: topInset + SPACING.sm }]}
          onPress={onClose}
        >
          <X size={20} color="#FFFFFF" strokeWidth={2.2} />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  closeBtn: {
    position: 'absolute',
    left: SPACING.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});
