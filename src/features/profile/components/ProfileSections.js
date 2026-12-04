import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import ProfilePressable from './ProfilePressable';
import { PROFILE_TYPE } from './profileDesign';

const useStyles = () => {
  const { colors } = useTheme();
  return { colors, styles: getStyles(colors) };
};

/** Section heading ("Quick access", "Preferences", …). */
export function SectionTitle({ children }) {
  const { styles } = useStyles();
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

/** 2-column grid of quick-access cards: icon, title, subtitle, chevron. */
export function QuickAccessGrid({ items }) {
  const { colors, styles } = useStyles();
  return (
    <View style={styles.grid}>
      {items.map(({ id, Icon, title, sub, badge, onPress }) => (
        <ProfilePressable
          key={id}
          onPress={onPress}
          containerStyle={styles.quickCell}
          style={styles.quick}
          accessibilityRole="button"
          accessibilityLabel={badge != null ? `${title}, ${badge}` : title}
          accessibilityHint={sub}
        >
          <View style={styles.quickTop}>
            <View style={styles.iconCircle}>
              <Icon size={18} color={colors.ink} />
            </View>
            {badge != null ? <Text style={styles.badge}>{badge}</Text> : null}
          </View>
          <Text style={styles.quickTitle}>{title}</Text>
          <View style={styles.quickBottom}>
            <Text style={styles.quickSub} numberOfLines={2}>
              {sub}
            </Text>
            <View style={styles.chevronCircle}>
              <ChevronRight size={14} color={colors.ink} strokeWidth={2.6} />
            </View>
          </View>
        </ProfilePressable>
      ))}
    </View>
  );
}

/** Grouped list: rows with icon circle, title, subtitle and a chevron. */
export function RowGroup({ rows }) {
  const { colors, styles } = useStyles();
  return (
    <View style={styles.group}>
      {rows.map(({ id, Icon, title, sub, onPress }, i) => (
        <React.Fragment key={id}>
          {/* Inset divider (starts after the icon), as in iOS grouped lists. */}
          {i > 0 ? <View style={styles.rowDivider} /> : null}
          <ProfilePressable
            onPress={onPress}
            scale={1}
            highlightColor={colors.surfaceMuted}
            style={[
              styles.row,
              i === 0 && styles.rowFirst,
              i === rows.length - 1 && styles.rowLast,
            ]}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityHint={sub}
          >
            <View style={styles.iconCircle}>
              <Icon size={18} color={colors.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{title}</Text>
              {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </ProfilePressable>
        </React.Fragment>
      ))}
    </View>
  );
}

function getStyles(colors) {
  const dark = colors.mode === 'dark';
  const card = {
    backgroundColor: colors.surface,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.divider,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: dark ? 0 : 0.05,
    shadowRadius: 16,
    elevation: dark ? 0 : 1,
  };
  return StyleSheet.create({
    sectionTitle: {
      ...FONTS.heading,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
      marginTop: SPACING.lg,
      marginBottom: SPACING.sm + 4,
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm + 4 },
    quickCell: { width: '48%', flexGrow: 1 },
    quick: { ...card, padding: SPACING.md },
    quickTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    badge: { ...FONTS.heading, ...PROFILE_TYPE.subhead, color: colors.ink },
    quickTitle: {
      ...FONTS.heading,
      ...PROFILE_TYPE.headline,
      color: colors.ink,
      marginTop: SPACING.sm + 4,
    },
    quickBottom: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.sm, marginTop: 2 },
    quickSub: {
      flex: 1,
      ...FONTS.body,
      ...PROFILE_TYPE.caption,
      color: colors.textMuted,
    },
    chevronCircle: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    group: card,
    // Round the press highlight on end rows (no overflow:hidden, which would
    // clip the iOS shadow).
    rowFirst: { borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg },
    rowLast: { borderBottomLeftRadius: RADIUS.lg, borderBottomRightRadius: RADIUS.lg },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm + 4,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm + 6,
      minHeight: 60,
    },
    rowDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.divider,
      marginLeft: SPACING.md + 36 + SPACING.sm + 4,
    },
    rowTitle: { ...FONTS.heading, ...PROFILE_TYPE.body, color: colors.ink },
    rowSub: { ...FONTS.body, ...PROFILE_TYPE.subhead, color: colors.textMuted, marginTop: 1 },
  });
}
