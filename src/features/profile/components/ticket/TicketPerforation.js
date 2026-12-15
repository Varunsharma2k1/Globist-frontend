import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING } from '../../../../theme';
import DashLine from './DashLine';
import { NOTCH } from './styles';

/**
 * The tear line: a dashed divider with a half-circle notch cut into each
 * edge. The row reaches over the ticket's outline and clips there, so each
 * notch (screen-coloured, outlined like the ticket) cuts cleanly through it.
 * Notches and divider share one wrapper, so they stay aligned everywhere.
 */
export default function TicketPerforation({ pal }) {
  const { colors } = useTheme();
  const bw = pal.borderWidth;
  const notch = {
    backgroundColor: colors.background,
    borderColor: pal.border,
    borderWidth: bw,
  };
  return (
    <View style={[styles.wrap, { marginHorizontal: -bw }]} accessible={false}>
      {/* Lower half takes the stub's tint, so the tear line splits the two. */}
      <View style={[styles.lower, { backgroundColor: pal.stub }]} />
      <DashLine color={pal.dash} thickness={1.5} style={styles.line} />
      <View style={[styles.notch, styles.left, notch]} />
      <View style={[styles.notch, styles.right, notch]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: NOTCH, justifyContent: 'center', overflow: 'hidden' },
  line: { marginHorizontal: SPACING.md + 2 },
  lower: { position: 'absolute', left: 0, right: 0, bottom: 0, top: NOTCH / 2 },
  notch: {
    position: 'absolute',
    top: 0,
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH / 2,
  },
  left: { left: -NOTCH / 2 },
  right: { right: -NOTCH / 2 },
});
