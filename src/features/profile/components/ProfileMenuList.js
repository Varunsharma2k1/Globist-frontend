import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import ProfilePressable from './ProfilePressable';
import { PROFILE_TYPE } from './profileDesign';

export default function ProfileMenuList({ items }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={styles.menuCard}>
      {items.map((item, index) => (
        <ProfilePressable
          key={item.id}
          style={[styles.menuRow, index < items.length - 1 && styles.menuRowDivider]}
          onPress={item.onPress}
          scale={1}
          highlightColor={colors.surfaceMuted}
          accessibilityRole="button"
          accessibilityLabel={item.count != null ? `${item.label}, ${item.count}` : item.label}
        >
          <item.icon size={21} color={colors.pastel.peach.fg} strokeWidth={1.8} />
          <Text style={styles.menuLabel}>{item.label}</Text>
          {item.count != null && <Text style={styles.menuCount}>{item.count}</Text>}
          <ChevronRight size={18} color={colors.textMuted} />
        </ProfilePressable>
      ))}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    menuCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.md,
      shadowColor: colors.ink,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
      elevation: 2,
      overflow: 'hidden',
    },
    menuRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm + 4,
      paddingHorizontal: SPACING.sm + 4,
      paddingVertical: SPACING.md,
    },
    menuRowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    menuCount: {
      ...FONTS.semibold,
      ...PROFILE_TYPE.subhead,
      color: colors.textMuted,
    },
    menuLabel: {
      flex: 1,
      ...FONTS.semibold,
      ...PROFILE_TYPE.headline,
      color: colors.ink,
    },
  });
}
