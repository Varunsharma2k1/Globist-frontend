import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import ProfilePressable from '../../../profile/components/ProfilePressable';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS, TYPE } from '../../../../theme';
import { partnerCard } from './partnerCard';

/**
 * Numbers card, styled like the Profile tab's grouped rows: label left,
 * value right, inset hairlines. A row with somewhere to go is tappable.
 */
export default function Ledger({ rows }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={styles.group}>
      {rows.map((row, i) => {
        const value =
          row.live != null ? (
            <Text style={styles.pair}>
              <Text style={{ color: colors.success }}>{row.live} live</Text>
              <Text style={{ color: colors.textMuted }}> · {row.drafts} drafts</Text>
            </Text>
          ) : (
            <Text style={styles.value} numberOfLines={1}>
              {row.value}
            </Text>
          );
        const ends = [i === 0 && styles.first, i === rows.length - 1 && styles.last];
        return (
          <React.Fragment key={row.label}>
            {i > 0 ? <View style={styles.divider} /> : null}
            {row.onPress ? (
              <ProfilePressable
                onPress={row.onPress}
                scale={1}
                highlightColor={colors.surfaceMuted}
                style={[styles.row, ...ends]}
                accessibilityRole="button"
                accessibilityLabel={`${row.label}, ${row.live != null ? `${row.live} live, ${row.drafts} drafts` : row.value}`}
              >
                <Text style={styles.label} numberOfLines={2}>
                  {row.label}
                </Text>
                {value}
              </ProfilePressable>
            ) : (
              <View style={[styles.row, ...ends]}>
                <Text style={styles.label} numberOfLines={2}>
                  {row.label}
                </Text>
                {value}
              </View>
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    group: partnerCard(colors),
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.sm + 4,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm + 4,
      minHeight: 52,
    },
    first: { borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg },
    last: { borderBottomLeftRadius: RADIUS.lg, borderBottomRightRadius: RADIUS.lg },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.divider,
      marginLeft: SPACING.md,
    },
    label: { ...FONTS.body, ...TYPE.body, color: colors.text, flex: 1 },
    value: { ...FONTS.heading, ...TYPE.headline, color: colors.ink },
    pair: { ...FONTS.heading, ...TYPE.subhead },
  });
}
