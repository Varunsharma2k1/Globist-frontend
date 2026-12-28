import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Check, X, Sparkles, Backpack, FileText } from 'lucide-react-native';
import SoonCard from '../../regionHub/components/SoonCard';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';

/**
 * Overview text plus Highlights / Inclusions / Exclusions / Things to carry lists.
 * Renders the blocks it's given (the page uses it twice, each with some of them);
 * one the agency hasn't filled says "coming soon".
 */
export default function TripInclusionsList(props) {
  const { description, highlights, inclusions, exclusions, packingList } = props;
  const given = (key) => key in props;
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);

  const List = ({ title, items, icon: Icon, tint, field }) =>
    !given(field) ? null : !items?.length ? (
      <View style={styles.block}>
        <Text style={typography.h3}>{title}</Text>
        <View style={styles.list}>
          <SoonCard icon={Icon} text={`${title} will be live here soon.`} />
        </View>
      </View>
    ) : (
      <View style={styles.block}>
        <Text style={typography.h3}>{title}</Text>
        <View style={styles.list}>
          {items.map((text) => (
            <View key={text} style={styles.row}>
              <Icon size={16} color={tint} strokeWidth={2.25} style={styles.icon} />
              <Text style={styles.rowText}>{text}</Text>
            </View>
          ))}
        </View>
      </View>
    );

  return (
    <>
      {given('description') ? (
        <View style={styles.block}>
          <Text style={typography.h3}>Overview</Text>
          {description ? (
            <Text style={styles.description}>{description}</Text>
          ) : (
            <View style={styles.list}>
              <SoonCard icon={FileText} text="The trip overview will be live here soon." />
            </View>
          )}
        </View>
      ) : null}
      <List
        field="highlights"
        title="Highlights"
        items={highlights}
        icon={Sparkles}
        tint={colors.ink}
      />
      <List
        field="inclusions"
        title="What's included"
        items={inclusions}
        icon={Check}
        tint={colors.success}
      />
      <List
        field="exclusions"
        title="Not included"
        items={exclusions}
        icon={X}
        tint={colors.error}
      />
      <List
        field="packingList"
        title="Things to carry"
        items={packingList}
        icon={Backpack}
        tint={colors.ink}
      />
    </>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    block: {
      marginBottom: SPACING.lg,
    },
    description: {
      ...FONTS.body,
      fontSize: 14,
      color: colors.text,
      lineHeight: 22,
      marginTop: SPACING.xs,
    },
    list: {
      marginTop: SPACING.sm,
      gap: SPACING.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: SPACING.sm,
    },
    icon: {
      marginTop: 2,
    },
    rowText: {
      flex: 1,
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
  });
}
