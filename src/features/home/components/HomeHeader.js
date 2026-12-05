import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { useTopInset } from '../../../hooks/useTopInset';

export default function HomeHeader() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const topInset = useTopInset();

  return (
    <View style={[styles.header, { paddingTop: topInset + SPACING.md }]}>
      <View style={styles.headerTextWrap}>
        {/* Large title: bold, tight, centred; quiet subtitle. */}
        <Text style={styles.appName} accessibilityRole="header">
          TripTape
        </Text>
        <Text style={styles.subHeader}>Discover travel</Text>
      </View>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    header: {
      alignItems: 'center',
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.lg,
      paddingBottom: SPACING.sm,
      backgroundColor: 'transparent', // Home's ambient glow shows through
    },
    headerTextWrap: {
      alignItems: 'center',
    },
    appName: {
      ...TYPE.hero,
      color: colors.heading,
    },
    subHeader: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 18,
      color: colors.textMuted,
      marginTop: 2,
    },
  });
}
