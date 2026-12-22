import React from 'react';
import { View, Text, Pressable, Linking, StyleSheet } from 'react-native';
import { Info, ExternalLink } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { KIND_LABEL, shortDate } from '../../regionHub/utils/hubStyle';
import { T } from '../../home/components/sections/layout';

// Shown under seasonal guide items: they repeat every year without fixed
// dates, so the page says so plainly instead of implying a confirmed event.
const SEASONAL_NOTE = {
  event:
    'Usually happens in these months. Exact dates change every year, so confirm locally before you plan around it.',
  road: 'This is the usual pattern for these months. Roads open and close with the weather, so check the latest status before you drive.',
  weather: 'What these months are usually like. Check the forecast a few days before you travel.',
};
// Don't-miss tips (hidden gems, food, stays) and anything else from the guide.
const DEFAULT_NOTE = 'From our travel guide. Things change, so check locally before you go.';

/** Only https links open (the source came from a web search). */
const openSource = (url) => {
  if (/^https:\/\//.test(url)) Linking.openURL(url).catch(() => {});
};

/**
 * The facts of an item: a When / Where / Type strip, its one-line summary,
 * the description, then how sure we are: a seasonal-guide note, or the news
 * source it came from.
 */
export default function HappeningAbout({ item, where }) {
  const { colors } = useTheme();
  const facts = [
    { label: 'When', value: item.when },
    { label: 'Where', value: where },
    { label: 'Type', value: KIND_LABEL[item.kind] },
  ].filter((fact) => fact.value);

  let note = null;
  if (item.source?.url) {
    const reported = item.reportedAt ? `Reported ${shortDate(item.reportedAt)} · ` : '';
    note = (
      <Pressable
        onPress={() => openSource(item.source.url)}
        style={[styles.note, { backgroundColor: colors.surfaceMuted }]}
        accessibilityRole="link"
        accessibilityLabel={`Open source: ${item.source.name}`}
      >
        <Text style={[T.meta, styles.noteText, { color: colors.textMuted }]}>
          {`${reported}Source: ${item.source.name || 'news report'}`}
        </Text>
        <ExternalLink size={14} color={colors.textMuted} />
      </Pressable>
    );
  } else if (item.seasonal) {
    note = (
      <View style={[styles.note, { backgroundColor: colors.surfaceMuted }]}>
        <Info size={15} color={colors.textMuted} style={styles.noteIcon} />
        <Text style={[T.meta, styles.noteText, { color: colors.textMuted }]}>
          {SEASONAL_NOTE[item.kind] || DEFAULT_NOTE}
        </Text>
      </View>
    );
  }

  return (
    <View>
      {facts.length ? (
        <View style={[styles.facts, { backgroundColor: colors.surfaceMuted }]}>
          {facts.map((fact, i) => (
            <View
              key={fact.label}
              style={[styles.cell, i > 0 && [styles.cellLine, { borderLeftColor: colors.divider }]]}
            >
              <Text style={[styles.value, { color: colors.heading }]} numberOfLines={2}>
                {fact.value}
              </Text>
              <Text style={[T.tileSub, { color: colors.textMuted }]}>{fact.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {item.meta ? <Text style={[styles.lead, { color: colors.heading }]}>{item.meta}</Text> : null}
      {item.body ? <Text style={[styles.body, { color: colors.text }]}>{item.body}</Text> : null}
      {note}
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: 'row', borderRadius: 16, paddingVertical: 12, marginBottom: 20 },
  cell: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 6 },
  cellLine: { borderLeftWidth: StyleSheet.hairlineWidth },
  value: { ...FONTS.display, fontSize: 15, lineHeight: 20, textAlign: 'center' },
  lead: { ...FONTS.semibold, fontSize: 17, lineHeight: 24, marginBottom: 10 },
  body: { ...FONTS.body, fontSize: 15.5, lineHeight: 24, marginBottom: 14 },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 14,
  },
  noteIcon: { marginTop: 1 },
  noteText: { flex: 1 },
});
