import React, { useEffect } from 'react';
import { View, TextInput, TouchableOpacity, Pressable } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SendHorizontal, ImagePlus, Camera, Check } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING } from '../../../theme';
import { WRITING_INPUT } from '../../../components/writingInput';
import ReplyBar from './ReplyBar';

/**
 * The bottom of a chat: the "Replying to / Editing" bar, photo + camera
 * buttons, the text box and the send button (which eases in when
 * there's something to send, and turns into a ✓ while editing).
 */
export default function ChatComposer({
  styles,
  inputRef,
  value,
  onChangeText,
  onSend,
  onPickPhotos,
  onTakePhoto,
  disabled,
  bottomPad,
  banner, // { mode: 'reply' | 'edit', who, text, onCancel } | null
}) {
  const { colors } = useTheme();
  const editing = banner?.mode === 'edit';
  const ready = Boolean(value.trim()) && !disabled;
  const scale = useSharedValue(ready ? 1 : 0.94);
  useEffect(() => {
    scale.value = withTiming(ready ? 1 : 0.94, { duration: 160, easing: Easing.out(Easing.cubic) });
  }, [ready, scale]);
  const sendStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <>
      {banner ? <ReplyBar {...banner} /> : null}
      <View style={[styles.composer, { paddingBottom: bottomPad }]}>
        {editing ? null : (
          <>
            <TouchableOpacity
              onPress={onPickPhotos}
              disabled={disabled}
              style={[styles.photoBtn, disabled && { opacity: 0.4 }]}
              accessibilityRole="button"
              accessibilityLabel="Send photos"
              hitSlop={6}
            >
              <ImagePlus size={22} color={colors.ink} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onTakePhoto}
              disabled={disabled}
              style={[styles.photoBtn, disabled && { opacity: 0.4 }]}
              accessibilityRole="button"
              accessibilityLabel="Take a photo"
              hitSlop={6}
            >
              <Camera size={22} color={colors.ink} />
            </TouchableOpacity>
          </>
        )}
        <TextInput
          ref={inputRef}
          {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
          style={[styles.input, { marginLeft: editing ? SPACING.xs : 0 }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={editing ? 'Edit message…' : 'Message…'}
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={4000}
        />
        <Animated.View style={sendStyle}>
          <Pressable
            onPress={onSend}
            disabled={!ready}
            style={[
              styles.sendBtn,
              ready && { backgroundColor: colors.ink },
              !ready && { opacity: 0.5 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={editing ? 'Save edit' : 'Send message'}
          >
            {editing ? (
              <Check size={20} color={ready ? colors.inkContrast : colors.ink} strokeWidth={2.6} />
            ) : (
              <SendHorizontal size={18} color={ready ? colors.inkContrast : colors.ink} />
            )}
          </Pressable>
        </Animated.View>
      </View>
    </>
  );
}
