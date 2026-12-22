import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { SPACING, FONTS } from '../theme';
import { useTheme } from '../hooks/useTheme';
import { useTopInset } from '../hooks/useTopInset';
import PressableScale from './PressableScale';

export default function Header({ title, onBack, rightElement, onPressTitle, titleA11yLabel }) {
  const topInset = useTopInset();
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.header,
        {
          height: 56 + topInset,
          paddingTop: topInset,
          backgroundColor: colors.background,
          borderBottomColor: colors.divider,
        },
      ]}
    >
      {onBack ? (
        <PressableScale
          onPress={onBack}
          style={styles.backBtn}
          scaleTo={0.9}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={22} color={colors.ink} />
        </PressableScale>
      ) : (
        <View style={styles.placeholder} />
      )}
      {onPressTitle ? (
        <TouchableOpacity
          onPress={onPressTitle}
          style={styles.titleBtn}
          activeOpacity={0.6}
          accessibilityRole="button"
          accessibilityLabel={titleA11yLabel || `Open ${title}'s profile`}
        >
          <Text style={[styles.title, { color: colors.ink }]} numberOfLines={1}>
            {title}
          </Text>
        </TouchableOpacity>
      ) : (
        <Text
          style={[styles.title, { color: colors.ink }]}
          numberOfLines={1}
          accessibilityRole="header"
        >
          {title}
        </Text>
      )}
      <View style={styles.rightContainer}>
        {rightElement || <View style={styles.placeholder} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    ...FONTS.heading,
    fontSize: 18,
    lineHeight: 23,
    flex: 1,
    textAlign: 'center',
  },
  titleBtn: { flex: 1, height: 40, justifyContent: 'center' },
  rightContainer: {
    width: 40,
    alignItems: 'flex-end',
  },
  placeholder: {
    width: 40,
  },
});
