/**
 * Props for any text box where people WRITE (messages, comments, captions,
 * reviews, notes, titles), so the keyboard fixes typos as they type:
 *
 *   <TextInput {...WRITING_INPUT} value={…} onChangeText={…} />
 *
 * Why it's needed: on iPhone, autocorrect is on unless turned off. On
 * Android, Gboard only shows suggestions when React Native isn't told
 * either way; it only auto-fixes a word (on space) when the box says
 * `autoCorrect: true`. So writing boxes say it explicitly.
 *
 * Don't use it for: emails, passwords, usernames, links, codes, numbers,
 * or searches for names and places (autocorrect would turn "Manali" into
 * "Manila"). Those keep `autoCorrect={false}` or the default.
 */
export const WRITING_INPUT = {
  autoCorrect: true,
  spellCheck: true, // the red underline on iPhone
  autoCapitalize: 'sentences', // a capital after each full stop
};

export default WRITING_INPUT;
