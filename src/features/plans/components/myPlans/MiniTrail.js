import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { STAGES, stageIndex, MAX_SCALE } from './stages';

/**
 * Five dots, Idea -> Places -> Vote -> Book -> Go. Steps reached fill in the
 * current stage's colour, the current one is a little bigger, and its name
 * sits after the trail.
 */
export default function MiniTrail({ stage }) {
  const { colors } = useTheme();
  const at = stageIndex(stage);
  const tone = colors.plans[STAGES[at].colorKey];
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`Stage: ${STAGES[at].label}, step ${at + 1} of ${STAGES.length}`}
    >
      {STAGES.map((s, i) => (
        <React.Fragment key={s.key}>
          {i > 0 ? (
            <View
              style={[styles.line, { backgroundColor: i <= at ? tone : colors.plans.trailDot }]}
            />
          ) : null}
          <View
            style={[
              i === at ? styles.current : styles.dot,
              { backgroundColor: i <= at ? tone : colors.plans.trailDot },
            ]}
          />
        </React.Fragment>
      ))}
      <Text style={[styles.label, { color: tone }]} maxFontSizeMultiplier={MAX_SCALE}>
        {STAGES[at].label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  current: { width: 9, height: 9, borderRadius: 4.5 },
  line: { width: 10, height: 1.5, borderRadius: 1 },
  label: { ...FONTS.semibold, fontSize: 12, lineHeight: 16, marginLeft: 8 },
});
