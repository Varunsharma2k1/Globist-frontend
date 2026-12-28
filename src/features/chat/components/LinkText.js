import React from 'react';
import { Text, Linking } from 'react-native';

// Links, emails and phone numbers inside a message. Only web, mail and phone
// links open; nothing else in a message can launch anything.
const TOKEN =
  /(https?:\/\/[^\s<>"]+|www\.[^\s<>"]+\.[^\s<>"]+|[\w.+-]+@[\w-]+\.[\w.-]+|\+?\d[\d\s-]{8,}\d)/gi;

function hrefFor(part) {
  if (/^https?:\/\//i.test(part)) return part.replace(/[.,!?)]+$/, '');
  if (/^www\./i.test(part)) return `https://${part.replace(/[.,!?)]+$/, '')}`;
  if (part.includes('@')) return `mailto:${part}`;
  const digits = part.replace(/[\s-]/g, '');
  return digits.replace(/\D/g, '').length >= 10 ? `tel:${digits}` : null;
}

/** A message's text, with links, emails and phone numbers tappable. */
export default function LinkText({ text, style, linkColor }) {
  if (!text) return <Text style={style} />;
  const parts = String(text).split(TOKEN);
  return (
    <Text style={style}>
      {parts.map((part, i) => {
        const href = i % 2 === 1 ? hrefFor(part) : null;
        if (!href) return part;
        return (
          <Text
            key={`${i}-${part}`}
            style={{ color: linkColor, textDecorationLine: 'underline' }}
            onPress={() => Linking.openURL(href).catch(() => {})}
            accessibilityRole="link"
          >
            {part}
          </Text>
        );
      })}
    </Text>
  );
}
