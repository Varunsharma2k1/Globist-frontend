import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import PressableScale from './PressableScale';
import { RADIUS, SPACING, FONTS } from '../theme';
import { useTheme } from '../hooks/useTheme';

export default function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  loadingTitle,
  style,
  textStyle,
}) {
  const { colors } = useTheme();
  const isPrimary = variant === 'primary';
  const isOutline = variant === 'outline';

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy: loading, disabled: loading }}
      style={[
        styles.button,
        isPrimary && { backgroundColor: colors.ink },
        isOutline && { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.ink },
        style,
      ]}
      onPress={onPress}
      disabled={loading}
    >
      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={isPrimary ? colors.inkContrast : colors.ink} />
          {loadingTitle ? (
            <Text
              style={[
                styles.text,
                isPrimary && { color: colors.inkContrast },
                isOutline && { color: colors.ink },
                textStyle,
              ]}
            >
              {loadingTitle}
            </Text>
          ) : null}
        </View>
      ) : (
        <Text
          style={[
            styles.text,
            isPrimary && { color: colors.inkContrast },
            isOutline && { color: colors.ink },
            textStyle,
          ]}
        >
          {title}
        </Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: SPACING.md - 2,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.pill,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  text: {
    ...FONTS.heading,
    fontSize: 14,
    lineHeight: 19,
  },
});
