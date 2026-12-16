import { parseRichText } from './richText';

/**
 * The bio editor's model: the text you see, plus a style for each
 * character ({ b, i, link }). The editor shows it styled (no ** marks),
 * and it's saved in the marks format RichText reads:
 *   **bold**  *italic*  ***both***  [label](url)
 *
 *   const doc = docFromMarks(user.bio);   // load
 *   docToMarks(doc)                         // save
 */

const PLAIN = { b: false, i: false, link: null };
const same = (x, y) => x.b === y.b && x.i === y.i && x.link === y.link;

/** "**hi** there" → { text: 'hi there', styles: [bold, bold, plain, …] } */
export function docFromMarks(marks = '') {
  let text = '';
  const styles = [];
  const walk = (parts, inherited) => {
    for (const p of parts) {
      if (p.bold) walk(p.bold, { ...inherited, b: true });
      else if (p.italic) walk(p.italic, { ...inherited, i: true });
      else {
        // A typed web address stays plain text (it's linked again when shown).
        const style = p.url && !p.bare ? { ...inherited, link: p.url } : inherited;
        text += p.text;
        for (let k = 0; k < p.text.length; k += 1) styles.push(style);
      }
    }
  };
  walk(parseRichText(marks), PLAIN);
  return { text, styles };
}

/** Neighbouring characters with the same style, as { text, b, i, link }. */
export function docRuns({ text, styles }) {
  const runs = [];
  for (let k = 0; k < text.length; k += 1) {
    const last = runs[runs.length - 1];
    if (last && same(last.style, styles[k])) last.text += text[k];
    else runs.push({ text: text[k], style: styles[k] });
  }
  return runs.map((r) => ({ text: r.text, ...r.style }));
}

// A * [ ] or \ you typed yourself is saved as \* \[ \] \\ so it isn't
// read back as a formatting mark (a typed *wow* stays *wow*, not italic).
const escapeMarks = (t) => t.replace(/[\\*[\]]/g, (ch) => `\\${ch}`);

/** The doc in the saved marks format. */
export function docToMarks(doc) {
  return docRuns(doc)
    .map((r) => {
      if (r.link) return `[${r.text.replace(/[[\]]/g, '')}](${r.link})`;
      const t = escapeMarks(r.text);
      if (r.b && r.i) return `***${t}***`;
      if (r.b) return `**${t}**`;
      if (r.i) return `*${t}*`;
      return t;
    })
    .join('');
}

// Exactly what changed, if `sel` (the cursor / selection just before the
// change) explains it: { at, removedEnd, added }. Otherwise null.
function changeAt(prev, next, sel) {
  if (!sel) return null;
  const gone = prev.length - next.length; // characters deleted (when shorter)
  const cursor = sel.start === sel.end ? sel.start : null;
  // Backspace: the `gone` characters just before the cursor.
  if (cursor != null && gone > 0 && cursor - gone >= 0) {
    if (next === prev.slice(0, cursor - gone) + prev.slice(cursor)) {
      return { at: cursor - gone, removedEnd: cursor, added: 0 };
    }
  }
  // Forward delete: the `gone` characters just after the cursor.
  if (cursor != null && gone > 0 && next === prev.slice(0, cursor) + prev.slice(cursor + gone)) {
    return { at: cursor, removedEnd: cursor + gone, added: 0 };
  }
  // Typing / pasting at the cursor, or over the selection.
  const added = next.length - (prev.length - (sel.end - sel.start));
  if (
    added >= 0 &&
    sel.end <= prev.length &&
    next.slice(0, sel.start) === prev.slice(0, sel.start) &&
    next.slice(sel.start + added) === prev.slice(sel.end)
  ) {
    return { at: sel.start, removedEnd: sel.end, added };
  }
  return null;
}

// What changed, found by comparing the start and end of both texts (when
// the cursor can't tell, e.g. autocorrect replacing a word).
function changeByDiff(prev, next) {
  let start = 0;
  while (start < prev.length && start < next.length && prev[start] === next[start]) start += 1;
  let end = 0;
  while (
    end < prev.length - start &&
    end < next.length - start &&
    prev[prev.length - 1 - end] === next[next.length - 1 - end]
  ) {
    end += 1;
  }
  return { at: start, removedEnd: prev.length - end, added: next.length - end - start };
}

/**
 * The text box changed from doc.text to `next`. Keeps every untouched
 * character's style; typed characters get `typing` ({ b, i }), and join a
 * link only when typed inside it.
 *
 * @param sels  where the cursor was just before the change: one selection,
 *   or a few guesses, most likely first (the first that explains the
 *   change wins; if none does, the texts are compared).
 */
export function applyTextChange(doc, next, typing, sels) {
  const prev = doc.text;
  const guesses = Array.isArray(sels) ? sels : [sels];
  let change = null;
  for (const sel of guesses) {
    change = changeAt(prev, next, sel);
    if (change) break;
  }
  const { at, removedEnd, added } = change || changeByDiff(prev, next);
  const left = doc.styles[at - 1];
  const right = doc.styles[removedEnd];
  const insideLink = left?.link && right?.link === left.link ? left.link : null;
  const newStyles = [];
  for (let k = 0; k < added; k += 1) {
    const ch = next[at + k];
    newStyles.push({
      b: Boolean(typing.b),
      i: Boolean(typing.i),
      link: ch === '\n' ? null : insideLink,
    });
  }
  return {
    text: next,
    styles: [...doc.styles.slice(0, at), ...newStyles, ...doc.styles.slice(removedEnd)],
  };
}

/**
 * The style new typing should have with the cursor at `at`: the character
 * to its left (or right, at the very start), like Notes / Word and like the
 * iPhone text box itself does. Links are never carried on.
 */
export function styleAt(doc, at) {
  const s = doc.styles[at - 1] || doc.styles[at];
  return { b: Boolean(s?.b), i: Boolean(s?.i) };
}

/** Is every character in [start, end) bold (key 'b') / italic ('i')? */
export function allHave(doc, start, end, key) {
  if (end <= start) return false;
  return doc.styles.slice(start, end).every((s) => s[key]);
}

/** Bold / italic on or off for [start, end): off if all have it, else on. */
export function toggleRange(doc, start, end, key) {
  const on = !allHave(doc, start, end, key);
  return {
    text: doc.text,
    styles: doc.styles.map((s, k) => (k >= start && k < end ? { ...s, [key]: on } : s)),
  };
}

/** Replaces [start, end) with `label`, linked to `url`. */
export function insertLink(doc, start, end, label, url) {
  const style = { ...PLAIN, link: url };
  return {
    text: doc.text.slice(0, start) + label + doc.text.slice(end),
    styles: [
      ...doc.styles.slice(0, start),
      ...Array.from(label, () => style),
      ...doc.styles.slice(end),
    ],
  };
}
