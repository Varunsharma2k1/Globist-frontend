import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Search, X } from 'lucide-react-native';
import Input from '../../../components/Input';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { useTopInset } from '../../../hooks/useTopInset';

/** Title + a search field that filters the states below as you type. */
export default function ExploreSearchHeader({ search, onChangeSearch }) {
  const { colors } = useTheme();
  const topInset = useTopInset();
  return (
    <View
      style={[
        styles.wrap,
        { paddingTop: topInset + SPACING.md, backgroundColor: colors.background },
      ]}
    >
      <Text style={[styles.eyebrow, { color: colors.textMuted }]}>EXPLORE INDIA</Text>
      <Text style={[TYPE.hero, styles.title, { color: colors.heading }]}>Where to next?</Text>
      <Input
        value={search}
        onChangeText={onChangeSearch}
        placeholder="Search a state"
        leftIcon={<Search size={17} color={colors.textMuted} />}
        rightIcon={search ? <X size={16} color={colors.textMuted} /> : null}
        onRightIconPress={search ? () => onChangeSearch('') : undefined}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm },
  eyebrow: {
    ...FONTS.display,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.6,
    marginBottom: SPACING.xs,
  },
  title: { marginBottom: SPACING.md },
  input: { marginBottom: 0 },
});
