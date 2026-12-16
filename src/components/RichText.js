import React from 'react';
import { Text, Linking, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { parseRichText } from '../utils/richText';

/**
 * Rich text for bios, written with a few simple marks (like WhatsApp):
 *
 *   **bold**              → bold
 *   *italic*              → italic (cursive)
 *   [my blog](blog.com)   → "my blog", a tappable link
 *   https://… / www.…     → a tappable link as-is
 *
 * Everything else shows exactly as typed: spaces, blank lines and line
 * breaks are kept (a <Text> keeps whitespace as-is).
 *
 *   <RichText text={user.bio} style={styles.bio} />
 */

function Pieces({ parts, linkStyle }) {
  return parts.map((p, i) => {
    if (p.bold) {
      return (
        <Text key={i} style={styles.bold}>
          <Pieces parts={p.bold} linkStyle={linkStyle} />
        </Text>
      );
    }
    if (p.italic) {
      return (
        <Text key={i} style={styles.italic}>
          <Pieces parts={p.italic} linkStyle={linkStyle} />
        </Text>
      );
    }
    if (p.url) {
      return (
        <Text
          key={i}
          style={linkStyle}
          onPress={() => Linking.openURL(p.url).catch(() => {})}
          accessibilityRole="link"
        >
          {p.text}
        </Text>
      );
    }
    return p.text;
  });
}

export default function RichText({ text, style, numberOfLines }) {
  const { colors } = useTheme();
  const linkStyle = [styles.link, { color: colors.link }]; // blue, like Instagram
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      <Pieces parts={parseRichText(text || '')} linkStyle={linkStyle} />
    </Text>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  link: { fontWeight: '600' },
});
