import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { RADIUS, SPACING, FONTS } from '../theme';
import { useTheme } from '../hooks/useTheme';
import { WRITING_INPUT } from './writingInput';

export default function Input({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  multiline,
  leftIcon,
  rightIcon,
  onRightIconPress,
  onSubmitEditing,
  returnKeyType,
  onFocus,
  onBlur,
  autoCapitalize,
  autoCorrect,
  autoComplete,
  textContentType,
  maxLength,
  autoFocus,
  inputRef, // optional: the TextInput, e.g. to focus it later
  style,
}) {
  const { colors } = useTheme();
  // A multi-line box is for writing (captions, descriptions, reports), so
  // the keyboard autocorrects there unless the screen says otherwise.
  // Single-line boxes (names, places, emails, numbers) keep the default.
  const writing = multiline && !secureTextEntry;
  return (
    <View style={[styles.container, style]}>
      {label && <Text style={[styles.label, { color: colors.text }]}>{label}</Text>}
      <View style={styles.inputWrap}>
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            { backgroundColor: colors.surfaceMuted, color: colors.text },
            leftIcon && styles.inputWithLeftIcon,
            rightIcon && styles.inputWithRightIcon,
            multiline && styles.multiline,
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          multiline={multiline}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          onFocus={onFocus}
          onBlur={onBlur}
          autoCapitalize={autoCapitalize ?? (writing ? WRITING_INPUT.autoCapitalize : undefined)}
          autoCorrect={autoCorrect ?? (writing ? true : undefined)}
          spellCheck={writing && autoCorrect !== false ? WRITING_INPUT.spellCheck : undefined}
          autoComplete={autoComplete}
          textContentType={textContentType}
          maxLength={maxLength}
          autoFocus={autoFocus}
        />
        {rightIcon && (
          <TouchableOpacity
            style={styles.rightIcon}
            onPress={onRightIconPress}
            disabled={!onRightIconPress}
          >
            {rightIcon}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    ...FONTS.semibold,
    fontSize: 14,
    lineHeight: 19,
    marginBottom: SPACING.xs,
  },
  inputWrap: {
    justifyContent: 'center',
  },
  input: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    ...FONTS.body,
    fontSize: 14,
  },
  inputWithLeftIcon: {
    paddingLeft: 44,
  },
  inputWithRightIcon: {
    paddingRight: 44,
  },
  multiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  leftIcon: {
    position: 'absolute',
    left: SPACING.md,
    zIndex: 1,
  },
  rightIcon: {
    position: 'absolute',
    right: SPACING.md,
    zIndex: 1,
  },
});
