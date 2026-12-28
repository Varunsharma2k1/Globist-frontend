/** The emoji you can react with (the server accepts only these). */
export const REACTIONS = ['❤️', '😂', '😮', '😢', '🔥', '👍'];

/** [{ emoji, count, mine }] in REACTIONS order, for the pills under a bubble. */
export function groupReactions(reactions, userId) {
  if (!reactions?.length) return [];
  const by = new Map();
  for (const r of reactions) {
    const g = by.get(r.emoji) || { emoji: r.emoji, count: 0, mine: false };
    g.count += 1;
    if (String(r.user) === String(userId)) g.mine = true;
    by.set(r.emoji, g);
  }
  return REACTIONS.filter((e) => by.has(e)).map((e) => by.get(e));
}

/** My reaction on a message, or null. */
export const myReaction = (reactions, userId) =>
  reactions?.find((r) => String(r.user) === String(userId))?.emoji || null;

/** The reactions after I pick `emoji` (null or the same one again = take mine off). */
export function withMyReaction(reactions, userId, emoji) {
  const others = (reactions || []).filter((r) => String(r.user) !== String(userId));
  return emoji ? [...others, { user: String(userId), emoji }] : others;
}

// One to three emoji and nothing else: drawn big, without a bubble. Built
// in a try: an engine without Unicode property escapes just skips it.
let EMOJI_ONLY = null;
try {
  EMOJI_ONLY = new RegExp(
    '^(?:\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier}|\\u200D\\p{Extended_Pictographic})*\\s*){1,3}$',
    'u'
  );
} catch {
  EMOJI_ONLY = null;
}
export const isBigEmoji = (text) =>
  Boolean(EMOJI_ONLY && text) && text.length <= 24 && EMOJI_ONLY.test(text.trim());
