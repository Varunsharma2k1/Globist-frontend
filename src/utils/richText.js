/**
 * The rich-text marks used in bios (see components/RichText for how they
 * look). Plain functions, no React, so they're easy to test.
 */

// One pattern per mark, tried left to right. The first that matches wins.
// Inside bold / italic, `\\.` lets an escaped character (like \*) through.
const TOKEN = new RegExp(
  [
    /\\(?<escaped>[\\*[\]])/.source, //                        \*  \[  \]  \\ → that character
    /\[(?<label>[^\]\n]+)\]\((?<url>[^)\s]+)\)/.source, //      [label](url)
    /\*\*\*(?<both>(?:\\.|[^*\n\\])+?)\*\*\*/.source, //        ***bold italic***
    /\*\*(?<bold>(?:\\.|[^\n\\])+?)\*\*/.source, //             **bold**
    /\*(?<italic>(?:\\.|[^*\n\\])+?)\*/.source, //              *italic*
    /(?<bare>(?:https?:\/\/|www\.)[^\s]+)/.source, //           a typed web address
  ].join('|'),
  'g'
);

// "blog.com" → "https://blog.com" (Linking needs the scheme).
const toUrl = (raw) => (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);

/**
 * Splits text into pieces: { text } plain, { bold: [...] }, { italic: [...] }
 * (bold and italic can hold more pieces, so **a *b* c** works), or
 * { text, url } for a link.
 */
export function parseRichText(text = '') {
  const parts = [];
  let last = 0;
  // A fresh copy each call: a 'g' regex remembers its position, and bold /
  // italic call this again on their inside text.
  const re = new RegExp(TOKEN.source, 'g');
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    const g = m.groups;
    if (g.escaped != null) {
      parts.push({ text: g.escaped }); // a * [ ] or \ you typed yourself
    } else if (g.label != null) {
      parts.push({ text: g.label, url: toUrl(g.url) });
    } else if (g.both != null) {
      parts.push({ bold: [{ italic: parseRichText(g.both) }] });
    } else if (g.bold != null) {
      parts.push({ bold: parseRichText(g.bold) });
    } else if (g.italic != null) {
      parts.push({ italic: parseRichText(g.italic) });
    } else {
      // Bare link: leave a sentence's closing punctuation outside it.
      const [, link, tail] = g.bare.match(/^(.*?)([.,!?;:)]*)$/);
      parts.push({ text: link, url: toUrl(link), bare: true }); // typed as-is, not [..](..)
      if (tail) parts.push({ text: tail });
    }
    last = re.lastIndex;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** How many characters a reader sees (the marks themselves don't count). */
export function visibleLength(text = '') {
  const count = (parts) =>
    parts.reduce(
      (n, p) => n + (p.bold ? count(p.bold) : p.italic ? count(p.italic) : p.text.length),
      0
    );
  return count(parseRichText(text));
}
